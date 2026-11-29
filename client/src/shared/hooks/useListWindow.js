import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Page-number pagination over an in-memory list. Resets to page 1 when the list's identity
 * key changes (e.g. a filter), and clamps when items shrink (e.g. after a delete).
 * shortcut: slices client-side because the API returns full lists; switch to server paging past a few thousand rows.
 */
export function usePaged(items = [], pageSize = 20, resetKey = "") {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  useEffect(() => setPage(1), [resetKey]);
  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);
  const current = Math.min(page, pages);
  const slice = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize]);
  return { slice, page: current, pages, setPage, total: items.length, pageSize };
}

/**
 * Progressive reveal ("infinite scroll"): shows `step` items, then more each time the
 * sentinel nears the viewport. Resets when `resetKey` changes.
 */
export function useIncremental(items = [], step = 20, resetKey = "") {
  const [count, setCount] = useState(step);
  useEffect(() => setCount(step), [resetKey, step]);
  const visible = useMemo(() => items.slice(0, count), [items, count]);
  const hasMore = count < items.length;
  const loadMore = () => setCount((c) => Math.min(c + step, items.length));
  return { visible, hasMore, loadMore, shown: visible.length, total: items.length };
}

/** Calls `onVisible` when the returned ref's element scrolls within 400px of the viewport. */
export function useInView(onVisible, enabled = true) {
  const ref = useRef(null);
  const cb = useRef(onVisible);
  cb.current = onVisible;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && cb.current(), { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [enabled]);
  return ref;
}
