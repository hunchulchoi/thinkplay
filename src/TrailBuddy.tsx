/** Small code-drawn mascot; decorative so it never becomes a touch target. */
export function TrailBuddy({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 104 110" fill="none" aria-hidden="true" focusable="false">
    <path d="M30 45C19 20 26 6 35 9C44 11 43 30 43 44M60 43C59 19 66 3 75 9C84 15 76 36 74 46" fill="#b7dcc8" stroke="#577965" strokeWidth="3"/>
    <path d="M33 35L32 19M68 33L73 17" stroke="#f6c7c0" strokeWidth="6" strokeLinecap="round"/>
    <rect x="17" y="34" width="71" height="66" rx="27" fill="#b7dcc8" stroke="#577965" strokeWidth="3"/>
    <ellipse cx="52" cy="78" rx="20" ry="14" fill="#e7f3dc"/>
    <circle cx="39" cy="58" r="3.5" fill="#4e4b59"/><circle cx="66" cy="58" r="3.5" fill="#4e4b59"/>
    <ellipse cx="30" cy="68" rx="7" ry="4" fill="#efb5ad"/><ellipse cx="75" cy="68" rx="7" ry="4" fill="#efb5ad"/>
    <path d="M47 68Q52 76 58 68" stroke="#4e4b59" strokeWidth="3" strokeLinecap="round"/>
    <path d="M19 77L10 70M87 78L96 69" stroke="#577965" strokeWidth="4" strokeLinecap="round"/>
    <path d="M38 100L35 105M66 100L69 105" stroke="#577965" strokeWidth="5" strokeLinecap="round"/>
  </svg>;
}
