import { useEffect, useState } from "react";
import type Column from "./models/Column";

export interface DataTableProps<T> {
  fetchData: () => Promise<T[]>;
  columns: Column<T>[];
  toolBarOptions?: { searchField?: { enable: boolean } };
}

// shortcut: minimal stand-in for the repo's DataTable (no search, paging or sorting).
export default function DataTable<T extends { id: number | string }>({ fetchData, columns }: DataTableProps<T>) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState(false);

  // Fetches once per mount; the parent passes a new key to refresh.
  useEffect(() => {
    let cancelled = false;
    fetchData().then(
      (data) => {
        if (!cancelled) setRows(data);
      },
      () => {
        if (!cancelled) setError(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <p className="text-sm text-destructive">Couldn't load the list.</p>;
  if (!rows) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b">
          {columns.map((column) => (
            <th key={column.field} className="py-2 pr-4 font-medium">
              {column.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-b">
            {columns.map((column) => (
              <td key={column.field} className="py-2 pr-4">
                {column.render ? column.render(row) : String(row[column.field] ?? "")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
