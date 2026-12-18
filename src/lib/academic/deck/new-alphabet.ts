import { toNewUzbekDeep } from "@/lib/uzbek-new-alphabet";
import type { SlideItem } from "./types";

/**
 * A slide's text in the 2026 Uzbek alphabet (ö, ğ, ş, ç).
 * Keys, layout kinds, the English photo query and the photo itself stay as they are.
 */
export function slideToNewUzbek<T extends SlideItem>(slide: T): T {
  const { image, imageQuery, type, chart, ...text } = slide;
  return {
    ...toNewUzbekDeep(text),
    type,
    image,
    imageQuery,
    chart: chart ? { ...toNewUzbekDeep(chart), type: chart.type, unit: chart.unit } : chart,
  } as T;
}
