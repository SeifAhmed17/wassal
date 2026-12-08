import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { EmptyState, SkeletonRows } from "@/components/app/common";
import { errorMessage } from "@/lib/api";

/** Skeletons while a query loads, its error when there is nothing to show, else the page. */
export function Loading<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  // Data already shown stays on screen when a background refetch fails; the toast says why.
  if (query.data !== undefined) return children(query.data);
  if (query.isError)
    return <EmptyState title="Could not load this" description={errorMessage(query.error)} />;
  return <SkeletonRows />;
}
