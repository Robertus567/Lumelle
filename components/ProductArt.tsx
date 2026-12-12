/** Ilustrasi produk buatan sendiri (SVG), dipakai saat pengrajin belum mengunggah foto. */

const PALETTES = [
  { bg: "#F6DFD6", a: "#C4523A", b: "#E9A48F", c: "#7A3626" },
  { bg: "#D8E8E3", a: "#24585A", b: "#7FB8AD", c: "#18403F" },
  { bg: "#F6E8C9", a: "#C08425", b: "#E8C374", c: "#7A5414" },
  { bg: "#E9E1F2", a: "#6D5598", b: "#B7A6D3", c: "#43345F" },
  { bg: "#F3DCE3", a: "#B84466", b: "#E6A0B4", c: "#6E2339" },
];

function pick(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTES[h % PALETTES.length];
}

/** Pola "tusuk" rajutan sebagai latar */
function Stitches({ color }: { color: string }) {
  return (
    <g opacity=".22" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round">
      {Array.from({ length: 6 }).map((_, r) =>
        Array.from({ length: 7 }).map((__, c) => (
          <path key={`${r}-${c}`} d={`M${18 + c * 28} ${22 + r * 30}q7 -9 14 0`} />
        ))
      )}
    </g>
  );
}

export function ProductArt({ category, seed, className }: { category: string; seed: string; className?: string }) {
  const p = pick(seed + category);
  const shape = (() => {
    switch (category) {
      case "boneka":
        return (
          <g>
            <circle cx="72" cy="62" r="13" fill={p.b} />
            <circle cx="128" cy="62" r="13" fill={p.b} />
            <circle cx="100" cy="88" r="36" fill={p.a} />
            <ellipse cx="100" cy="148" rx="42" ry="36" fill={p.a} />
            <ellipse cx="100" cy="100" rx="15" ry="11" fill={p.b} />
            <circle cx="87" cy="82" r="4" fill={p.c} />
            <circle cx="113" cy="82" r="4" fill={p.c} />
            <path d="M95 99q5 5 10 0" stroke={p.c} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <ellipse cx="100" cy="152" rx="20" ry="17" fill={p.b} opacity=".8" />
          </g>
        );
      case "tas":
        return (
          <g>
            <path d="M74 76q26-40 52 0" stroke={p.c} strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M52 78h96l-10 96H62z" fill={p.a} />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M60 ${98 + i * 20}q20-10 40 0t40 0`} stroke={p.b} strokeWidth="4" fill="none" />
            ))}
          </g>
        );
      case "gantungan":
        return (
          <g>
            <circle cx="100" cy="40" r="14" fill="none" stroke={p.c} strokeWidth="4" />
            <path d="M100 54v14" stroke={p.c} strokeWidth="4" />
            <ellipse cx="100" cy="100" rx="34" ry="32" fill={p.a} />
            {[-30, -15, 0, 15, 30].map((x, i) => (
              <path key={i} d={`M${100 + x} 126q${x / 3} 22 ${x / 2 + 4} 40`} stroke={p.a} strokeWidth="9" fill="none" strokeLinecap="round" />
            ))}
            <circle cx="88" cy="96" r="4.5" fill={p.c} />
            <circle cx="112" cy="96" r="4.5" fill={p.c} />
            <circle cx="80" cy="108" r="5" fill={p.b} />
            <circle cx="120" cy="108" r="5" fill={p.b} />
          </g>
        );
      case "tatakan":
        return (
          <g>
            <path d="M100 160 40 104q0-44 60-56 60 12 60 56z" fill={p.a} />
            {[-40, -20, 0, 20, 40].map((x, i) => (
              <path key={i} d={`M100 156L${100 + x} 58`} stroke={p.b} strokeWidth="4" />
            ))}
            <rect x="86" y="154" width="28" height="12" rx="5" fill={p.c} />
          </g>
        );
      case "topi":
        return (
          <g>
            <ellipse cx="100" cy="140" rx="74" ry="20" fill={p.c} />
            <path d="M56 138q-4-70 44-74 48 4 44 74z" fill={p.a} />
            <path d="M58 122q42 10 84 0" stroke={p.b} strokeWidth="6" fill="none" />
          </g>
        );
      case "bunga":
        return (
          <g>
            {[-34, 0, 34].map((x, i) => (
              <g key={i}>
                <path d={`M${100 + x} ${96 + Math.abs(x) / 3}Q${100 + x / 2} 140 100 176`} stroke={p.c} strokeWidth="5" fill="none" />
                <path
                  d={`M${84 + x} ${74 + Math.abs(x) / 3}q16-22 32 0v18q-16 12-32 0z`}
                  fill={i === 1 ? p.a : p.b}
                />
              </g>
            ))}
            <path d="M80 160l20 22 20-22z" fill={p.c} opacity=".85" />
          </g>
        );
      case "dompet":
        return (
          <g>
            <rect x="52" y="70" width="96" height="80" rx="24" fill={p.a} />
            <path d="M58 92h84" stroke={p.c} strokeWidth="5" strokeDasharray="2 7" strokeLinecap="round" />
            <circle cx="140" cy="92" r="7" fill={p.b} />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="100" cy="104" r="52" fill={p.a} />
            <path d="M54 88q46 20 92 0M50 110q50 18 100 0M60 132q40 14 80 0" stroke={p.b} strokeWidth="5" fill="none" />
            <path d="M140 140q20 12 20 30" stroke={p.a} strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        );
    }
  })();
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`Ilustrasi ${category}`}>
      <rect width="200" height="200" fill={p.bg} />
      <Stitches color={p.a} />
      {shape}
    </svg>
  );
}

export function ProductImage({
  imageId,
  category,
  name,
  className,
}: {
  imageId: string | null;
  category: string;
  name: string;
  className?: string;
}) {
  if (imageId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/img/${imageId}`} alt={name} loading="lazy" decoding="async" className={className + " object-cover"} />;
  }
  return <ProductArt category={category} seed={name} className={className} />;
}
