import { useMemo, useState } from "react";

/**
 * Client-side search + dropdown filters for an in-memory list.
 * `search(item)` returns the text to match; `fields[key](item)` returns the value a dropdown filters on.
 * Dropdown options are derived from the data, so they never list values that don't exist.
 * shortcut: filters the list the API already returned; move to server-side query params once lists are paged by the API.
 */
export function useListFilter(items = [], { search, fields = {} } = {}) {
  const [query, setQuery] = useState("");
  const [values, setValues] = useState({});
  const needle = query.trim().toLowerCase();

  const options = useMemo(() => {
    const out = {};
    for (const [key, get] of Object.entries(fields)) {
      out[key] = [...new Set(items.map(get).filter((v) => v !== undefined && v !== null && v !== ""))].sort((a, b) => String(a).localeCompare(String(b)));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (needle && !String(search?.(item) ?? "").toLowerCase().includes(needle)) return false;
        return Object.entries(values).every(([key, v]) => !v || String(fields[key]?.(item)) === v);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, needle, values]
  );

  const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));
  const active = Boolean(needle) || Object.values(values).some(Boolean);
  const reset = () => {
    setQuery("");
    setValues({});
  };
  // Stable string that changes whenever the filter changes (used to reset pagination).
  const key = `${needle}|${Object.entries(values).map(([k, v]) => `${k}=${v}`).join("&")}`;

  return { query, setQuery, values, setValue, options, filtered, active, reset, key, total: items.length };
}
