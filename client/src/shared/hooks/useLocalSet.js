import { useCallback, useEffect, useState } from "react";

const read = (key) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {
    return new Set();
  }
};

/**
 * A set of ids persisted in localStorage and synced across components and tabs.
 * shortcut: device-local only (no saved-jobs/shortlist API yet), move to the server when one exists.
 */
export function useLocalSet(key) {
  const [ids, setIds] = useState(() => read(key));

  useEffect(() => {
    const sync = (e) => (!e.key || e.key === key) && setIds(read(key));
    window.addEventListener("storage", sync);
    window.addEventListener(`localset:${key}`, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(`localset:${key}`, sync);
    };
  }, [key]);

  const toggle = useCallback(
    (id) => {
      const next = read(key);
      next.has(id) ? next.delete(id) : next.add(id);
      localStorage.setItem(key, JSON.stringify([...next]));
      window.dispatchEvent(new Event(`localset:${key}`));
    },
    [key]
  );

  return { ids, has: (id) => ids.has(id), toggle };
}

export const useSavedJobs = () => useLocalSet("fk:saved-jobs");
export const useShortlist = () => useLocalSet("fk:shortlist");
