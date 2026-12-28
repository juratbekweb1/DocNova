import { DocumentStatus, DocumentType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildDocumentSlug } from "@/lib/academic/topic-parser";
import { WORK_KINDS, workKindOf, type WorkKind } from "@/lib/work-kinds";

/** What the Word export needs besides the text. */
export interface WorkDetails {
  workType: string;
  subject?: string;
  university?: string;
  faculty?: string;
  studentName?: string;
  teacherName?: string;
  language?: string;
  year?: string;
}

export interface SavedDeck {
  style: string;
  language: string;
  slides: unknown[];
}

interface NewWork extends WorkDetails {
  userId: string | undefined;
  kind?: WorkKind;
  topic: string;
  markdown?: string;
  deck?: SavedDeck;
}

interface WorkSnapshot {
  markdown?: string;
  deck?: SavedDeck;
}

export interface WorkListItem {
  id: string;
  title: string;
  kind: WorkKind;
  createdAt: string;
  href: string;
  /** The text is stored whole, so it can be downloaded as Word from the list. */
  hasText: boolean;
}

export interface SavedWork extends WorkSnapshot {
  id: string;
  title: string;
  kind: WorkKind;
  createdAt: string;
  details: WorkDetails;
}

const LIST_LIMIT = 300;

/** The topic, or for a work written from a photo its first heading. */
function titleOf({ topic, markdown, workType }: NewWork): string {
  const heading = markdown?.match(/^#{1,3}\s+(.+)$/m)?.[1]?.replace(/[*_]/g, "");
  return (topic.trim() || heading?.trim() || workType).slice(0, 200);
}

/**
 * Keeps a finished work in its owner's "Mening ishlarim". The work itself is already made, so a
 * failure here is only logged: it must not take the result away from the user.
 */
export async function saveWork(work: NewWork): Promise<string | null> {
  const { userId, kind, topic: _topic, markdown, deck, ...details } = work;
  if (!userId || (!markdown?.trim() && !deck?.slides.length)) return null;
  try {
    const title = titleOf(work);
    const saved = await prisma.document.create({
      data: {
        userId,
        type: DocumentType.REPORT,
        title,
        slug: buildDocumentSlug(title),
        status: DocumentStatus.PUBLISHED,
        metadata: {
          create: {
            key: "work",
            value: {
              ...details,
              kind: kind ?? workKindOf(details.workType),
            } as Prisma.InputJsonValue,
          },
        },
        versions: {
          create: {
            version: 1,
            snapshot: { markdown, deck } as unknown as Prisma.InputJsonValue,
          },
        },
      },
      select: { id: true },
    });
    return saved.id;
  } catch (error) {
    console.error("[SAVE_WORK_ERROR]", error);
    return null;
  }
}

type Metadata = { key: string; value: Prisma.JsonValue }[];

function readDetails(metadata: Metadata): { details: WorkDetails; kind: WorkKind | null } {
  const work = metadata.find((m) => m.key === "work")?.value;
  if (work && typeof work === "object" && !Array.isArray(work)) {
    const { kind, ...details } = work as unknown as WorkDetails & { kind: WorkKind };
    return { details, kind: WORK_KINDS.includes(kind) ? kind : workKindOf(details.workType) };
  }
  // Works made in the Telegram bot keep their fields one by one.
  const text = (key: string) => {
    const value = metadata.find((m) => m.key === key)?.value;
    return typeof value === "string" ? value : "";
  };
  const workType = text("workType");
  return {
    details: { workType, subject: text("subject") },
    kind: workType ? workKindOf(workType) : null,
  };
}

const WORK_KEYS: Prisma.DocumentMetadataWhereInput = {
  key: { in: ["work", "workType", "subject"] },
};

export async function listWorks(userId: string, limit = LIST_LIMIT): Promise<WorkListItem[]> {
  const documents = await prisma.document.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      title: true,
      type: true,
      createdAt: true,
      metadata: { where: WORK_KEYS, select: { key: true, value: true } },
    },
  });
  return documents.map((doc) => {
    const { kind } = readDetails(doc.metadata);
    const isCv = doc.type === DocumentType.CV || doc.type === DocumentType.RESUME;
    return {
      id: doc.id,
      title: doc.title,
      kind: kind ?? (isCv ? "cv" : "other"),
      createdAt: doc.createdAt.toISOString(),
      href:
        kind === "slides"
          ? `/academic/presentation?work=${doc.id}`
          : kind
            ? `/dashboard/documents/${doc.id}`
            : `/dashboard/editor/${doc.id}`,
      hasText: Boolean(kind && kind !== "slides"),
    };
  });
}

/** One saved work with its text, or null when it is not this user's or has no saved text. */
export async function getWork(userId: string, id: string): Promise<SavedWork | null> {
  const doc = await prisma.document.findFirst({
    where: { id, userId, deletedAt: null },
    select: {
      id: true,
      title: true,
      createdAt: true,
      metadata: { where: WORK_KEYS, select: { key: true, value: true } },
      versions: { orderBy: { version: "desc" }, take: 1, select: { snapshot: true } },
    },
  });
  if (!doc) return null;
  const { details, kind } = readDetails(doc.metadata);
  const snapshot = doc.versions[0]?.snapshot as unknown as WorkSnapshot | undefined;
  if (!kind || !snapshot || (!snapshot.markdown && !snapshot.deck)) return null;
  return {
    id: doc.id,
    title: doc.title,
    kind,
    createdAt: doc.createdAt.toISOString(),
    details,
    markdown: snapshot.markdown,
    deck: snapshot.deck,
  };
}

/** Takes a document off its owner's list. False when there is no such document. */
export async function removeWork(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: { id, userId, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  return count > 0;
}
