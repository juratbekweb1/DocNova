/**
 * Finds one topic-matching photo for each presentation slide.
 *
 * Source order:
 *  1. Pexels (only when PEXELS_API_KEY is set: free, optional).
 *  2. Wikimedia Commons (free, no key, always available).
 *
 * Every failure is swallowed: a slide without a photo still works.
 */

export interface SlideImage {
  url: string;
  width: number;
  height: number;
  credit: string;
  source: "wikimedia" | "pexels" | "user";
}

interface Candidate extends SlideImage {
  score: number;
}

/** Hosts the image proxy may fetch from. Keep in sync with the sources above. */
export const ALLOWED_IMAGE_HOSTS = [
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "images.pexels.com",
] as const;

export function isAllowedImageUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (
      u.protocol === "https:" &&
      (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(u.hostname) &&
      !u.username &&
      !u.password &&
      (u.port === "" || u.port === "443")
    );
  } catch {
    return false;
  }
}

const USER_AGENT = "DocNovaSlides/1.0 (https://www.docnova.uz)";

// File names that are almost never a good slide photo (logos, maps, schemes,
// scans of old books and documents, artworks, memorials, old photos, space
// hardware). Tested against the name with "_", "-" and "." turned into spaces,
// so \b works between words. "graph" is matched as a whole word only: the
// geograph.org.uk photos are some of the best on Commons.
const BAD_TITLE =
  /logo|\bmap\b|karta|flag|coat of arms|emblem|\bseal\b|\b(?:chart|graph|diagram|schema|schematic|infographic)s?\b|\bicons?\b|signature|\bsigns?\b|scan|\bpage\b|poster|stamp|screenshot|museum|painting|exhibition|sculpture|book|illustrat|engraving|lithograph|manuscript|newspaper|magazine|catalog|advert|memorial|plaque|tombstone|\bgraves?\b|cuneiform|spacecraft|satellite|astronaut|\bsvs ?\d|\blang [a-z]{2}\b|\befta\d|\b(?:1[0-8]\d\d|19[0-6]\d)s?\b|\bca ?\d{4}\b|\b(?:svg|tiff?|gif|pdf|djvu)$/i;

// Very long file names are whole descriptions (often of museum objects), and
// Commons serves them as "thumbnail.jpg".
const MAX_TITLE_LENGTH = 110;

export function isBadTitle(title: string): boolean {
  const name = title.replace(/^File:/i, "");
  return name.length > MAX_TITLE_LENGTH || BAD_TITLE.test(name.replace(/[_\-.]/g, " ").trim());
}

// Linking and abstract words: a file name that only shares one of these with
// the query is not about the same thing.
const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "into",
  "future",
  "modern",
  "new",
  "concept",
  "strategy",
  "success",
  "development",
  "analysis",
  "digital",
]);

/**
 * True when the file name shares a word stem with the search phrase. Commons
 * search also matches description text, which often brings unrelated photos;
 * requiring the subject in the file name keeps pictures on topic.
 */
export function titleMatchesQuery(title: string, query: string): boolean {
  const name = title.toLowerCase().replace(/[_\-.]/g, " ");
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  if (words.length === 0) return false;
  const hits = words.filter((w) => name.includes(w.slice(0, 5))).length;
  // Two shared words when the phrase has two or more, so one generic word
  // ("desk", "office") alone is not enough.
  return hits >= Math.min(2, words.length);
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreShape(width: number, height: number): number {
  const ratio = width / Math.max(1, height);
  let score = 0;
  if (ratio >= 1.2 && ratio <= 2.2) score += 3;
  else if (ratio >= 1) score += 1;
  else score -= 2;
  if (width >= 900) score += 1;
  return score;
}

interface WikimediaPage {
  title?: string;
  index?: number;
  imageinfo?: Array<{
    mime?: string;
    width?: number;
    height?: number;
    thumburl?: string;
    thumbwidth?: number;
    thumbheight?: number;
    extmetadata?: {
      Artist?: { value?: string };
      LicenseShortName?: { value?: string };
    };
  }>;
}

export async function searchWikimedia(query: string, signal?: AbortSignal): Promise<Candidate[]> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName",
    iiurlwidth: "1024",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal,
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
  const pages = Object.values(json.query?.pages ?? {});

  const out: Candidate[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    const title = page.title ?? "";
    if (
      !info?.thumburl ||
      info.mime !== "image/jpeg" ||
      isBadTitle(title) ||
      !titleMatchesQuery(title, query)
    ) {
      continue;
    }
    const width = info.thumbwidth ?? info.width ?? 0;
    const height = info.thumbheight ?? info.height ?? 0;
    if (width < 500 || height < 300 || !isAllowedImageUrl(info.thumburl)) continue;

    const artist = stripHtml(info.extmetadata?.Artist?.value ?? "").slice(0, 60);
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value ?? "");
    const credit = [artist, license].filter(Boolean).join(", ");
    out.push({
      url: info.thumburl,
      width,
      height,
      credit: credit ? `Wikimedia Commons: ${credit}` : "Wikimedia Commons",
      source: "wikimedia",
      // Search rank matters most; shape breaks ties.
      score: scoreShape(width, height) - (page.index ?? 0) * 0.4,
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

interface PexelsPhoto {
  width?: number;
  height?: number;
  photographer?: string;
  src?: { large?: string; landscape?: string };
}

export async function searchPexels(
  query: string,
  apiKey: string,
  signal?: AbortSignal
): Promise<Candidate[]> {
  const params = new URLSearchParams({ query, per_page: "8", orientation: "landscape" });
  const res = await fetch(`https://api.pexels.com/v1/search?${params}`, {
    headers: { Authorization: apiKey },
    signal,
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { photos?: PexelsPhoto[] };
  return (json.photos ?? [])
    .map((p, i): Candidate | null => {
      const url = p.src?.landscape || p.src?.large;
      if (!url || !isAllowedImageUrl(url)) return null;
      return {
        url,
        width: 1200,
        height: 627,
        credit: p.photographer ? `Pexels: ${p.photographer}` : "Pexels",
        source: "pexels",
        score: 10 - i * 0.4,
      };
    })
    .filter((c): c is Candidate => c !== null);
}

/** Turns an AI-written image query into a short, clean search phrase. */
export function cleanImageQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 5)
    .join(" ")
    .slice(0, 60);
}

/**
 * The phrase itself, then shorter forms of it. Commons search needs every word to match, so
 * AI phrases like "kindergarten teacher reading circle" often find nothing while
 * "kindergarten teacher" finds good photos. One word alone brought off-topic photos.
 */
export function queryVariants(query: string): string[] {
  const all = query.split(" ").filter(Boolean);
  const key = all.filter((w) => w.length >= 3 && !STOP_WORDS.has(w.toLowerCase()));
  const variants = [
    query,
    key.slice(0, 3).join(" "),
    key.slice(0, 2).join(" "),
    key.slice(-2).join(" "),
  ];
  return Array.from(new Set(variants.filter(Boolean)));
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

export interface FindSlideImagesOptions {
  /** Used when a slide has no query of its own, and as a last resort. */
  fallbackQuery?: string;
  timeoutMs?: number;
  pexelsApiKey?: string;
  /** Slides that show a photo; the others get null without a search. Default: all. */
  wanted?: boolean[];
}

/**
 * Returns one image (or null) per query, in order. Each slide gets a
 * different photo when possible.
 */
export async function findSlideImages(
  queries: string[],
  { fallbackQuery = "", timeoutMs = 10_000, pexelsApiKey, wanted }: FindSlideImagesOptions = {}
): Promise<(SlideImage | null)[]> {
  if (queries.length === 0) return [];
  const signal = AbortSignal.timeout(timeoutMs);
  const cache = new Map<string, Promise<Candidate[]>>();

  const search = (q: string): Promise<Candidate[]> => {
    const key = q.toLowerCase();
    if (!key) return Promise.resolve([]);
    let hit = cache.get(key);
    if (!hit) {
      hit = (async () => {
        try {
          if (pexelsApiKey) {
            const fromPexels = await searchPexels(q, pexelsApiKey, signal);
            if (fromPexels.length > 0) return fromPexels;
          }
          return await searchWikimedia(q, signal);
        } catch {
          return [];
        }
      })();
      cache.set(key, hit);
    }
    return hit;
  };

  const cleanFallback = cleanImageQuery(fallbackQuery);
  const isWanted = (i: number) => wanted?.[i] ?? true;
  const effective = queries.map((q, i) => (isWanted(i) ? cleanImageQuery(q) || cleanFallback : ""));

  // The first variant of each phrase that finds anything; searched in parallel.
  const firstHit = async (q: string): Promise<Candidate[]> => {
    for (const variant of queryVariants(q)) {
      const found = await search(variant);
      if (found.length > 0) return found;
    }
    return [];
  };
  const own = await mapWithConcurrency(effective, 6, firstHit);
  const fallbackPool = cleanFallback ? await firstHit(cleanFallback) : [];

  // Hand out photos in slide order so no two slides show the same picture.
  const used = new Set<string>();
  const take = (pool: Candidate[]): SlideImage | null => {
    const pick = pool.find((c) => !used.has(c.url));
    if (!pick) return null;
    used.add(pick.url);
    return {
      url: pick.url,
      width: pick.width,
      height: pick.height,
      credit: pick.credit,
      source: pick.source,
    };
  };
  const out = effective.map((q, i) => (q ? take(own[i]) || take(fallbackPool) : null));

  // Slides still without a photo get the best unused photo found for the other slides of the
  // same deck: those searches were all about this topic too.
  const leftovers = own.flat().sort((a, b) => b.score - a.score);
  return out.map((img, i) => (img || !effective[i] ? img : take(leftovers)));
}
