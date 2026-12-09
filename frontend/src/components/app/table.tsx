import { Children, useState, type ComponentProps, type ReactNode } from "react";
import { Pager } from "@/components/app/common";
import { cn } from "@/lib/utils";

/** A responsive table with a capped page size and horizontal scrolling on narrow screens. */
export function Table({
  head,
  children,
  footer,
  pagination = true,
}: {
  head: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  pagination?: boolean;
}) {
  const rows = Children.toArray(children);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-border-strong/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{head}</tr>
          </thead>
          <tbody className="divide-y divide-border [&>tr]:transition-colors [&>tr]:duration-200 [&>tr:hover]:bg-accent/20">
            {rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
          </tbody>
          {footer && <tfoot className="border-t border-border">{footer}</tfoot>}
        </table>
      </div>
      {pagination && (
        <Pager
          page={currentPage}
          pageSize={pageSize}
          totalCount={rows.length}
          onPage={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </>
  );
}

export function Th({ right, className, ...props }: ComponentProps<"th"> & { right?: boolean }) {
  return (
    <th className={cn("px-4 py-3 font-medium", right && "text-right", className)} {...props} />
  );
}

export function Td({ right, className, ...props }: ComponentProps<"td"> & { right?: boolean }) {
  return (
    <td
      className={cn("px-4 py-3 align-middle", right && "text-right tnum", className)}
      {...props}
    />
  );
}
