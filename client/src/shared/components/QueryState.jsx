import { AlertTriangle } from "lucide-react";
import LoadingState from "./LoadingState";
import Skeleton from "./Skeleton";
import EmptyState from "./EmptyState";
import { getErrorMessage } from "@/shared/api/httpClient";
import { useThrottledCallback } from "@/shared/hooks/useThrottledCallback";

/**
 * Renders loading / error states for a TanStack query, otherwise its children.
 * Keeps every data-driven section honest: no placeholder records while loading.
 */
/** `skeleton`: "rows" | "list" | "cards" | "kanban" | "kv", or "spinner" for a centered spinner. */
export default function QueryState({ query, loadingLabel = "Loading", compact = true, skeleton = "rows", skeletonCount, children }) {
  const retry = useThrottledCallback(() => query.refetch(), 2000);
  if (query.isLoading) {
    if (skeleton === "spinner") return <LoadingState label={loadingLabel} compact={compact} />;
    return (
      <div role="status" aria-busy="true" aria-label={loadingLabel}>
        <Skeleton variant={skeleton} count={skeletonCount} />
      </div>
    );
  }
  if (query.isError) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load this section"
        action={
          <button className="btn btn-outline btn-sm" onClick={retry}>
            Try again
          </button>
        }
      >
        {getErrorMessage(query.error)}
      </EmptyState>
    );
  }
  return children;
}

