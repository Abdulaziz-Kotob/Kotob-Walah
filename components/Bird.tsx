// An origami starling, used for the trail, loading and empty states.
export default function Bird({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="-80 -80 165 90" aria-hidden="true">
      <polygon points="-74,-18 -30,-31 -28,-16" fill="#4a4d52"/>
      <polygon points="-74,-18 -28,-16 -64,-6" fill="#5c5f65"/>
      <polygon points="-30,-31 0,-62 30,-52 10,-30" fill="#6b6e74"/>
      <polygon points="-28,-16 -30,-31 10,-30 12,-6" fill="#7a7d83"/>
      <polygon points="10,-30 30,-52 37,-28 12,-6" fill="#8e9197"/>
      <g className="wing"><polygon points="-36,-30 -2,-57 18,-36" fill="#575a60"/>
      <polygon points="-36,-30 18,-36 4,-21" fill="#6f7278"/>
      </g>
      <polygon points="22,-56 38,-75 55,-63 34,-46" fill="#45484d"/>
      <polygon points="30,-52 55,-63 41,-43" fill="#5f6268"/>
      <polygon points="51,-67 78,-59 53,-59" fill="#f2b40c"/>
      <polygon points="53,-59 78,-59 55,-54" fill="#c99412"/>
      <circle cx="42" cy="-62" r="2.8" fill="#f4f1e6"/>
      <polyline points="2,-12 -1,0" stroke="#d98b3a" strokeWidth="3" fill="none"/>
      <polyline points="13,-10 13,0" stroke="#d98b3a" strokeWidth="3" fill="none"/>
    </svg>
  );
}
