import type { ReactNode } from 'react';
import { AppText } from './AppText';

export interface TableColumn<Row> { key: string; title: string; render: (row: Row) => ReactNode }
/** Web only: the mobile app shows the same data as cards. */
export function Table<Row extends { id: string }>({ label, columns, rows, emptyState }: { label: string; columns: TableColumn<Row>[]; rows: Row[]; emptyState: ReactNode }) {
  if (!rows.length) return <>{emptyState}</>;
  return (
    <div className="overflow-x-auto">
      <table aria-label={label} className="w-full text-start text-xs text-ink">
        <thead><tr className="border-b border-border">{columns.map((c) => <th key={c.key} scope="col" className="px-3 py-2.5 text-start"><AppText text={c.title} size="caption" weight="bold" color="inkMuted" /></th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-border last:border-0">{columns.map((c) => <td key={c.key} className="px-3 py-2.5 align-middle">{c.render(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
