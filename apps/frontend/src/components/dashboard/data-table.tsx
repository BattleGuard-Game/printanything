import { ReactNode } from 'react';

interface DataTableProps<T> {
  columns: string[];
  data: T[];
  renderRow: (row: T) => ReactNode;
  loading?: boolean;
  error?: string;
}

export function DataTable<T>({
  columns,
  data,
  renderRow,
  loading,
  error,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg border">
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-4 bg-slate-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-200">
          {data.map((row, i) => (
            <tr key={i}>{renderRow(row)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}