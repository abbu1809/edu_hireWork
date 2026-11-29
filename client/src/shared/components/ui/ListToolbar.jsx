import { Search, X } from "lucide-react";

/**
 * Compact filter row: search box, data-driven dropdowns, "n of total" and Clear.
 * `selects`: [{ key, label, format?(value) }] — options come from `filter.options[key]`.
 * `segment`: optional { key, options: [[value, label]] } rendered as a segmented control instead of a dropdown.
 */
export default function ListToolbar({ filter, placeholder = "Search", selects = [], segment, label = "items", compact = false }) {
  const { query, setQuery, values, setValue, options, filtered, active, reset, total } = filter;
  if (!total) return null;
  return (
    <div className={`list-toolbar${compact ? " is-compact" : ""}`} role="search">
      <label className="list-toolbar-search">
        <Search size={15} aria-hidden="true" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      </label>

      {segment && (
        <div className="segmented" role="tablist" aria-label={segment.label || "Filter"}>
          {segment.options.map(([value, text]) => (
            <button key={value || "all"} type="button" role="tab" aria-selected={(values[segment.key] || "") === value} onClick={() => setValue(segment.key, value)}>
              {text}
            </button>
          ))}
        </div>
      )}

      {selects
        .filter((s) => (options[s.key] || []).length > 1)
        .map((s) => (
          <select key={s.key} className="input-select input-compact" value={values[s.key] || ""} onChange={(e) => setValue(s.key, e.target.value)} aria-label={s.label}>
            <option value="">{`All ${s.label.toLowerCase()}`}</option>
            {options[s.key].map((v) => (
              <option key={v} value={v}>{s.format ? s.format(v) : v}</option>
            ))}
          </select>
        ))}

      <span className="list-toolbar-meta">
        <span className="mono">{active ? `${filtered.length} of ${total}` : total}</span> {label}
        {active && (
          <button type="button" className="list-toolbar-clear" onClick={reset}>
            <X size={13} aria-hidden="true" /> Clear
          </button>
        )}
      </span>
    </div>
  );
}

/** "IN_PROGRESS" → "In progress", "TEACHER" → "Teacher". */
export const humanize = (v) => {
  const s = String(v ?? "").replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Shown when filters hide every row of a non-empty list. */
export function NoMatches({ filter }) {
  if (!filter.active || filter.filtered.length || !filter.total) return null;
  return (
    <div className="no-matches">
      No matches for these filters.
      <button type="button" className="list-toolbar-clear" onClick={filter.reset}>Clear filters</button>
    </div>
  );
}
