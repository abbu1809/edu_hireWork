import { ChevronLeft, ChevronRight } from "lucide-react";
import { useInView } from "@/shared/hooks/useListWindow";

/** Page numbers to show: first, last, current ±1, with gaps as "…". */
const pageList = (page, pages) => {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i && p - sorted[i - 1] > 1 ? ["gap" + p, p] : [p]));
};

/** "1–20 of 140" + prev / page numbers / next. Renders nothing when everything fits on one page. */
export default function Pager({ page, pages, setPage, total, pageSize, label = "items" }) {
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="pager" aria-label="Pagination">
      <span className="pager-count">
        <span className="mono">{from}–{to}</span> of <span className="mono">{total}</span> {label}
      </span>
      <span className="pager-buttons">
        <button type="button" className="pager-btn" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="Previous page">
          <ChevronLeft size={15} />
        </button>
        {pageList(page, pages).map((p) =>
          typeof p === "string" ? (
            <span key={p} className="pager-gap">…</span>
          ) : (
            <button key={p} type="button" className="pager-btn" aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)}>
              {p}
            </button>
          )
        )}
        <button type="button" className="pager-btn" onClick={() => setPage(page + 1)} disabled={page === pages} aria-label="Next page">
          <ChevronRight size={15} />
        </button>
      </span>
    </nav>
  );
}

/** Infinite-scroll footer: auto-loads near the bottom, with a button for keyboard users and no-JS-observer browsers. */
export function LoadMore({ hasMore, loadMore, shown, total, label = "items" }) {
  const ref = useInView(loadMore, hasMore);
  if (!total) return null;
  return (
    <div ref={ref} className="load-more">
      {hasMore ? (
        <button type="button" className="btn btn-outline btn-sm" onClick={loadMore}>
          Show more <span className="mono" style={{ color: "var(--text-faint)", fontSize: 12 }}>{shown}/{total}</span>
        </button>
      ) : (
        total > 12 && <span>All {total} {label} shown</span>
      )}
    </div>
  );
}
