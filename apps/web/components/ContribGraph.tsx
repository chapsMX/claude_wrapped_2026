import { dayLevel, leadingBlanks } from '@/lib/format';

/** 53 weeks × 7 days, Monday-first columns, same levels as the packaging. */
export function ContribGraph({ daily, year, cell, gap, radius = 2 }: { daily: number[]; year: number; cell: number; gap: number; radius?: number }) {
  const lead = leadingBlanks(year);
  const total = Math.ceil((lead + daily.length) / 7) * 7;
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...daily,
    ...Array<null>(total - lead - daily.length).fill(null),
  ];
  return (
    <div
      role="img"
      aria-label={`Gráfica de actividad diaria de ${year}`}
      style={{ display: 'grid', gridAutoFlow: 'column', gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoColumns: `${cell}px`, gap }}
    >
      {cells.map((v, i) => (
        <div key={i} style={v === null ? { width: cell, height: cell } : { width: cell, height: cell, borderRadius: radius, background: dayLevel(v) }} />
      ))}
    </div>
  );
}
