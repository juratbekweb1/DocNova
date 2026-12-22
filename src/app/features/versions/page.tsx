"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Check, Clock, GitBranch, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import type { CvDraft } from "@/lib/cv-draft";
import {
  compareCvs,
  currentCv,
  cvParts,
  deleteCvVersion,
  loadCvVersions,
  restoreCvVersion,
  saveCvVersion,
  type CvField,
  type CvVersion,
} from "@/lib/cv-versions";

type Notice = "saved" | "restored" | "deleted" | "failed";

interface Copy {
  description: string;
  nameLabel: string;
  namePlaceholder: string;
  save: string;
  noCv: string;
  openCv: string;
  noVersions: string;
  autoName: string;
  sameAsNow: string;
  differs: string;
  inVersion: string;
  inCurrent: string;
  content: string;
  empty: string;
  restore: string;
  remove: string;
  confirmRemove: string;
  cancel: string;
  device: string;
  notices: Record<Notice, string>;
  fields: Record<CvField, string>;
}

const COPY: Record<"uz" | "ru" | "en" | "tr", Copy> = {
  uz: {
    description:
      "CV’ingizning nusxasini nom berib saqlang, masalan har bir ish joyi uchun alohida. Eski nusxani istalgan payt ko‘rib, qaytarishingiz mumkin.",
    nameLabel: "Hozirgi CV’dan nusxa saqlash",
    namePlaceholder: "Masalan: Bank uchun",
    save: "Saqlash",
    noCv: "Avval CV yarating. Keyin shu yerda uning nusxalarini saqlaysiz.",
    openCv: "CV’ni ochish",
    noVersions: "Hali saqlangan nusxa yo‘q.",
    autoName: "Qaytarishdan oldingi CV",
    sameAsNow: "Hozirgi CV’ingiz shu nusxa bilan bir xil.",
    differs: "Hozirgi CV’dan farqi",
    inVersion: "Shu nusxada",
    inCurrent: "Hozirgi CV’da",
    content: "Nusxadagi ma’lumotlar",
    empty: "bo‘sh",
    restore: "Shu nusxani qaytarish",
    remove: "O‘chirish",
    confirmRemove: "Ha, o‘chirilsin",
    cancel: "Yo‘q",
    device:
      "Nusxalar faqat shu qurilmada saqlanadi. Brauzer ma’lumotlari tozalansa, ular ham o‘chadi.",
    notices: {
      saved: "Nusxa saqlandi.",
      restored: "Nusxa qaytarildi. Oldingi CV’ingiz ham ro‘yxatda turibdi.",
      deleted: "Nusxa o‘chirildi.",
      failed: "Brauzer saqlay olmadi: joy tugagan yoki ruxsat yo‘q. CV’ingiz o‘zgarmadi.",
    },
    fields: {
      fullName: "Ism familiya",
      role: "Lavozim",
      email: "Email",
      phone: "Telefon",
      location: "Manzil",
      website: "Havola",
      summary: "Xulosa",
      experiences: "Ish tajribasi",
      education: "Ta’lim",
      skills: "Ko‘nikmalar",
      languages: "Tillar",
      template: "Shablon",
    },
  },
  ru: {
    description:
      "Сохраняйте копии резюме под своими названиями, например для каждой вакансии. Старую копию можно посмотреть и вернуть в любой момент.",
    nameLabel: "Сохранить копию текущего резюме",
    namePlaceholder: "Например: для банка",
    save: "Сохранить",
    noCv: "Сначала создайте резюме. Потом здесь можно сохранять его копии.",
    openCv: "Открыть резюме",
    noVersions: "Сохранённых копий пока нет.",
    autoName: "Резюме до восстановления",
    sameAsNow: "Текущее резюме совпадает с этой копией.",
    differs: "Отличия от текущего резюме",
    inVersion: "В этой копии",
    inCurrent: "В текущем резюме",
    content: "Что в копии",
    empty: "пусто",
    restore: "Вернуть эту копию",
    remove: "Удалить",
    confirmRemove: "Да, удалить",
    cancel: "Нет",
    device:
      "Копии хранятся только на этом устройстве. Если очистить данные браузера, они удалятся.",
    notices: {
      saved: "Копия сохранена.",
      restored: "Копия возвращена. Предыдущее резюме тоже есть в списке.",
      deleted: "Копия удалена.",
      failed: "Браузер не смог сохранить: нет места или доступа. Резюме не изменилось.",
    },
    fields: {
      fullName: "Имя и фамилия",
      role: "Должность",
      email: "Email",
      phone: "Телефон",
      location: "Адрес",
      website: "Ссылка",
      summary: "О себе",
      experiences: "Опыт работы",
      education: "Образование",
      skills: "Навыки",
      languages: "Языки",
      template: "Шаблон",
    },
  },
  en: {
    description:
      "Save named copies of your CV, for example one for each job. You can look at an old copy and bring it back at any time.",
    nameLabel: "Save a copy of your current CV",
    namePlaceholder: "For example: for the bank",
    save: "Save",
    noCv: "Create a CV first. Then you can save copies of it here.",
    openCv: "Open the CV",
    noVersions: "No saved copies yet.",
    autoName: "CV before restoring",
    sameAsNow: "Your current CV is the same as this copy.",
    differs: "Differences from your current CV",
    inVersion: "In this copy",
    inCurrent: "In the current CV",
    content: "What is in this copy",
    empty: "empty",
    restore: "Restore this copy",
    remove: "Delete",
    confirmRemove: "Yes, delete",
    cancel: "No",
    device: "Copies are kept on this device only. Clearing the browser data deletes them.",
    notices: {
      saved: "Copy saved.",
      restored: "Copy restored. Your previous CV is in the list too.",
      deleted: "Copy deleted.",
      failed: "The browser could not save: no space or no permission. Your CV has not changed.",
    },
    fields: {
      fullName: "Full name",
      role: "Position",
      email: "Email",
      phone: "Phone",
      location: "Address",
      website: "Link",
      summary: "Summary",
      experiences: "Work experience",
      education: "Education",
      skills: "Skills",
      languages: "Languages",
      template: "Template",
    },
  },
  tr: {
    description:
      "Özgeçmişinizin kopyalarını isim vererek kaydedin, örneğin her iş için ayrı. Eski bir kopyaya istediğiniz zaman bakıp geri yükleyebilirsiniz.",
    nameLabel: "Şu anki özgeçmişin kopyasını kaydet",
    namePlaceholder: "Örneğin: banka için",
    save: "Kaydet",
    noCv: "Önce bir özgeçmiş oluşturun. Sonra kopyalarını burada kaydedebilirsiniz.",
    openCv: "Özgeçmişi aç",
    noVersions: "Henüz kayıtlı kopya yok.",
    autoName: "Geri yüklemeden önceki özgeçmiş",
    sameAsNow: "Şu anki özgeçmişiniz bu kopyayla aynı.",
    differs: "Şu anki özgeçmişten farkı",
    inVersion: "Bu kopyada",
    inCurrent: "Şu anki özgeçmişte",
    content: "Kopyadaki bilgiler",
    empty: "boş",
    restore: "Bu kopyayı geri yükle",
    remove: "Sil",
    confirmRemove: "Evet, sil",
    cancel: "Hayır",
    device: "Kopyalar yalnızca bu cihazda saklanır. Tarayıcı verileri temizlenirse silinir.",
    notices: {
      saved: "Kopya kaydedildi.",
      restored: "Kopya geri yüklendi. Önceki özgeçmişiniz de listede.",
      deleted: "Kopya silindi.",
      failed: "Tarayıcı kaydedemedi: yer veya izin yok. Özgeçmişiniz değişmedi.",
    },
    fields: {
      fullName: "Ad soyad",
      role: "Pozisyon",
      email: "E-posta",
      phone: "Telefon",
      location: "Adres",
      website: "Bağlantı",
      summary: "Özet",
      experiences: "İş deneyimi",
      education: "Eğitim",
      skills: "Beceriler",
      languages: "Diller",
      template: "Şablon",
    },
  },
};

function formatDate(iso: string) {
  const date = new Date(iso);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}

const panel = "border-border bg-surface-elevated rounded-2xl border backdrop-blur-sm";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-50";
const plainButton =
  "border-border text-foreground-secondary hover:text-foreground inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors";

export default function VersionsPage() {
  const { t, lang } = useLanguage();
  const copy = COPY[lang as keyof typeof COPY] ?? COPY.uz;
  const { data: session, status } = useSession();
  const userId = session?.user?.id;

  const [data, setData] = useState<{ current: CvDraft | null; versions: CvVersion[] } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setData({ current: currentCv(userId), versions: loadCvVersions(userId) });
  }, [userId]);

  useEffect(() => {
    if (status === "loading") return;
    const timer = setTimeout(refresh, 0);
    // The CV may be edited in another tab.
    window.addEventListener("storage", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", refresh);
    };
  }, [status, refresh]);

  const versions = data?.versions ?? [];
  const current = data?.current ?? null;
  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];
  const titleOf = (version: CvVersion) => (version.auto ? copy.autoName : version.name);

  const finish = (ok: boolean, done: Notice) => {
    setNotice(ok ? done : "failed");
    setConfirmingId(null);
    refresh();
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    // Read again: the CV may have changed since this page was opened.
    const cv = currentCv(userId);
    if (!cv || !name.trim()) return;
    const ok = saveCvVersion(userId, name.trim(), cv);
    if (ok) {
      setName("");
      setSelectedId(null);
    }
    finish(ok, "saved");
  };

  const differences = selected && current ? compareCvs(selected.cv, current) : [];

  return (
    <div className="min-h-screen bg-transparent pb-20">
      {/* Hero */}
      <div className="border-border relative overflow-hidden border-b">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 right-1/3 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15),transparent_70%)]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/30 bg-gradient-to-br from-blue-500/20 to-indigo-500/10">
              <GitBranch className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <div className="text-xs font-semibold tracking-widest text-blue-400 uppercase">
                {t.versionsFeature}
              </div>
              <h1 className="text-foreground text-2xl font-bold">{t.versionsTitle}</h1>
            </div>
          </div>
          <p className="text-foreground-secondary max-w-2xl">{copy.description}</p>
        </div>
      </div>

      {data && (
        <div className="mx-auto max-w-7xl space-y-6 px-6 py-10 sm:px-8">
          {current ? (
            <form onSubmit={handleSave} className={`${panel} p-4`}>
              <label htmlFor="version-name" className="text-foreground text-sm font-semibold">
                {copy.nameLabel}
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  id="version-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  placeholder={copy.namePlaceholder}
                  className="bg-background border-border text-foreground focus:border-primary min-w-0 flex-1 basis-56 rounded-xl border px-3 py-2 text-sm focus:outline-none"
                />
                <button type="submit" disabled={!name.trim()} className={primaryButton}>
                  <Plus className="h-3.5 w-3.5" /> {copy.save}
                </button>
                <Link href="/cv-builder?tab=editor" className={plainButton}>
                  {copy.openCv} &rarr;
                </Link>
              </div>
              <p className="text-foreground-secondary mt-3 text-xs">{copy.device}</p>
            </form>
          ) : (
            <div className={`${panel} flex flex-wrap items-center justify-between gap-4 p-6`}>
              <p className="text-foreground text-sm">{copy.noCv}</p>
              <Link href="/cv-builder?tab=editor" className={primaryButton}>
                {copy.openCv} &rarr;
              </Link>
            </div>
          )}

          {notice && (
            <p
              role="status"
              className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${
                notice === "failed"
                  ? "border-red-500/40 bg-red-500/10 text-red-400"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
              }`}
            >
              {notice !== "failed" && <Check className="h-4 w-4 shrink-0" />}
              {copy.notices[notice]}
            </p>
          )}

          {!selected && current && (
            <p className="text-foreground-secondary text-sm">{copy.noVersions}</p>
          )}

          {selected && (
            <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
              <div className={`${panel} self-start p-4`}>
                <h2 className="text-foreground mb-3 text-sm font-semibold">
                  {t.allVersions} ({versions.length})
                </h2>
                <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
                  {versions.map((version) => (
                    <li key={version.id}>
                      <button
                        onClick={() => {
                          setSelectedId(version.id);
                          setConfirmingId(null);
                          setNotice(null);
                        }}
                        aria-current={version.id === selected.id}
                        className={`w-full rounded-xl border p-3 text-left transition-all ${
                          version.id === selected.id
                            ? "border-blue-400/20 bg-blue-500/15"
                            : "hover:bg-surface border-transparent"
                        }`}
                      >
                        <span className="text-foreground block truncate text-sm font-medium">
                          {titleOf(version)}
                        </span>
                        <span className="text-foreground-secondary mt-0.5 flex items-center gap-1.5 text-xs">
                          <Clock className="h-3 w-3" /> {formatDate(version.savedAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`${panel} min-w-0 p-6`}>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-foreground text-lg font-bold break-words">
                      {titleOf(selected)}
                    </h2>
                    <p className="text-foreground-secondary flex items-center gap-2 text-sm">
                      <Clock className="h-3.5 w-3.5" /> {formatDate(selected.savedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(!current || differences.length > 0) && (
                      <button
                        onClick={() => finish(restoreCvVersion(userId, selected), "restored")}
                        className={primaryButton}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> {copy.restore}
                      </button>
                    )}
                    {confirmingId === selected.id ? (
                      <>
                        <button
                          onClick={() => finish(deleteCvVersion(userId, selected.id), "deleted")}
                          className={`${plainButton} border-red-500/40 text-red-400`}
                        >
                          {copy.confirmRemove}
                        </button>
                        <button onClick={() => setConfirmingId(null)} className={plainButton}>
                          {copy.cancel}
                        </button>
                      </>
                    ) : (
                      <button onClick={() => setConfirmingId(selected.id)} className={plainButton}>
                        <Trash2 className="h-3.5 w-3.5" /> {copy.remove}
                      </button>
                    )}
                  </div>
                </div>

                {current && differences.length === 0 && (
                  <p className="text-foreground-secondary mb-5 text-sm">{copy.sameAsNow}</p>
                )}
                {differences.length > 0 && (
                  <section className="mb-6">
                    <h3 className="text-foreground mb-3 text-sm font-semibold">{copy.differs}</h3>
                    <div className="space-y-3">
                      {differences.map(({ field, before, after }) => (
                        <div key={field} className="border-border rounded-xl border p-3">
                          <p className="text-foreground mb-2 text-xs font-semibold">
                            {copy.fields[field]}
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {[
                              { label: copy.inVersion, text: before },
                              { label: copy.inCurrent, text: after },
                            ].map(({ label, text }) => (
                              <div key={label} className="min-w-0">
                                <p className="text-foreground-secondary text-xs">{label}</p>
                                <p className="text-foreground text-sm break-words whitespace-pre-line">
                                  {text || (
                                    <span className="text-foreground-secondary italic">
                                      {copy.empty}
                                    </span>
                                  )}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <h3 className="text-foreground mb-3 text-sm font-semibold">{copy.content}</h3>
                <dl className="space-y-3">
                  {cvParts(selected.cv)
                    .filter(({ text }) => text.trim())
                    .map(({ field, text }) => (
                      <div key={field} className="grid gap-1 sm:grid-cols-[140px_1fr]">
                        <dt className="text-foreground-secondary text-xs sm:pt-0.5">
                          {copy.fields[field]}
                        </dt>
                        <dd className="text-foreground min-w-0 text-sm break-words whitespace-pre-line">
                          {text}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
