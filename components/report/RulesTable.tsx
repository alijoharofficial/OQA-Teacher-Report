import type { ReactNode } from 'react';

/** Compact two-column table used in "How scoring works". */
export function RulesTable({ head, rows }: { head: [string, string]; rows: [ReactNode, ReactNode][] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="py-1.5 font-medium">{head[0]}</th>
          <th className="py-1.5 text-right font-medium">{head[1]}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map(([a, b], i) => (
          <tr key={i}>
            <td className="py-1.5 pr-3">{a}</td>
            <td className="py-1.5 text-right font-medium tabular-nums">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
