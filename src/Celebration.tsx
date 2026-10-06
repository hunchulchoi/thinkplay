import type { CSSProperties } from 'react';

export function Celebration({ style }: { style: CSSProperties }) {
  return <div className="celebration" style={style} aria-hidden="true" data-testid="celebration">
    {Array.from({ length: 24 }, (_, index) => <i key={index} style={{
      '--dx': `${Math.cos(index * Math.PI / 12) * (90 + index % 4 * 22)}px`,
      '--dy': `${Math.sin(index * Math.PI / 12) * 130 - 60}px`,
      '--spin': `${index % 2 ? '-' : ''}${160 + index * 23}deg`,
      '--delay': `${index % 3 * .035}s`,
      background: ['#f5ad69', '#b49ad9', '#8bc5aa', '#e7c357', '#eea6b2'][index % 5],
    } as CSSProperties}/>)}
    <span>✦</span>
  </div>;
}
