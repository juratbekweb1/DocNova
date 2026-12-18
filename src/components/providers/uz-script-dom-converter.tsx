"use client";

import { useEffect, type RefObject } from "react";
import { toNewUzbekAlphabet } from "@/lib/uzbek-new-alphabet";

/** Elements whose text is code, typed input or otherwise must stay as written. */
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "KBD"]);
const ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"] as const;

/**
 * Text that must not change: code, inputs, anything inside `data-uz-keep`,
 * or inside an element marked as another language (lang="en", lang="ru"...).
 */
function shouldSkip(el: Element | null): boolean {
  for (let node = el; node; node = node.parentElement) {
    if (SKIP_TAGS.has(node.tagName)) return true;
    if (node.hasAttribute("data-uz-keep")) return true;
    if ((node as HTMLElement).isContentEditable) return true;
    const lang = node.getAttribute("lang");
    if (lang) return !lang.toLowerCase().startsWith("uz");
  }
  return false;
}

/**
 * React compares server HTML with its own render while it hydrates, and parts
 * inside <Suspense> hydrate later than the rest. Text changed before that makes
 * React throw a hydration error, so only touch elements React already owns
 * (it tags each hydrated element with a "__reactFiber$..." key).
 */
function isHydrated(el: Element | null): boolean {
  if (!el) return false;
  for (const key in el) {
    if (key.startsWith("__reactFiber$")) return true;
  }
  return false;
}

function convertText(node: Text) {
  const value = node.nodeValue;
  if (!value || !value.trim()) return;
  if (!isHydrated(node.parentElement)) return;
  if (shouldSkip(node.parentElement)) return;
  const next = toNewUzbekAlphabet(value);
  if (next !== value) node.nodeValue = next;
}

function convertAttributes(el: Element) {
  if (!isHydrated(el) || shouldSkip(el)) return;
  for (const name of ATTRIBUTES) {
    const value = el.getAttribute(name);
    if (!value) continue;
    const next = toNewUzbekAlphabet(value);
    if (next !== value) el.setAttribute(name, next);
  }
}

function convertTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    convertText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const rootEl = root as Element;
  if (rootEl.closest("[data-uz-keep]")) return;
  convertAttributes(rootEl);
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) convertText(n as Text);
    else convertAttributes(n as Element);
  }
}

/** Convert everything under `root` now and keep converting what React renders into it later. */
function watchAndConvert(root: Element): () => void {
  convertTree(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") {
        convertText(record.target as Text);
      } else if (record.type === "attributes") {
        convertAttributes(record.target as Element);
      } else {
        record.addedNodes.forEach((node) => convertTree(node));
      }
    }
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRIBUTES],
  });
  // Hydration changes nothing in the DOM, so nothing tells us when a late
  // <Suspense> part is ready: look again a few times while the page settles.
  // Often at first, then every 1.5 s for a minute (slow phones, slow chunks).
  let timer = 0;
  const startedAt = Date.now();
  const rescan = () => {
    convertTree(root);
    const elapsed = Date.now() - startedAt;
    if (elapsed < 60_000) timer = window.setTimeout(rescan, elapsed < 3_000 ? 300 : 1_500);
  };
  timer = window.setTimeout(rescan, 300);
  return () => {
    observer.disconnect();
    window.clearTimeout(timer);
  };
}

/**
 * Shows every Uzbek text on the page in the new 2026 alphabet (ö, ğ, ş, ç).
 * Most interface text is hard-coded in components, so instead of rewriting
 * each one this converts what is rendered and keeps watching for new text.
 * Converting is idempotent, so React re-rendering old text just gets converted again.
 */
export function UzScriptDomConverter() {
  useEffect(() => {
    const convertTitle = () => {
      const next = toNewUzbekAlphabet(document.title);
      if (next !== document.title) document.title = next;
    };
    const stop = watchAndConvert(document.body);
    convertTitle();

    const titleEl = document.querySelector("title");
    const titleObserver = new MutationObserver(convertTitle);
    if (titleEl)
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });

    return () => {
      stop();
      titleObserver.disconnect();
    };
  }, []);

  return null;
}

/**
 * Same conversion for one part of the page, e.g. a document preview the user
 * asked to have in the new alphabet while the interface stays in the old one.
 */
export function useUzScriptDomScope(ref: RefObject<Element | null>, active: boolean) {
  useEffect(() => {
    if (!active || !ref.current) return;
    return watchAndConvert(ref.current);
  }, [ref, active]);
}
