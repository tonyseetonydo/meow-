"use client";

import { Cat } from "@/lib/catEngine";

type Props = {
  cat: Cat;
  size?: number;
  className?: string;
};

const patternColor = (base: string) => {
  if (base === "#2c2c2c") return "#666666";
  return "#5a3b1f";
};

export default function CatSprite({ cat, size = 72, className = "" }: Props) {
  const c = cat.appearance.coatColor;
  const eye = cat.appearance.eyeColor;
  const mark = patternColor(c);

  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={`pixelated ${className}`} aria-label={`Cat sprite for ${cat.name}`}>
      <rect x="6" y="1" width="2" height="2" fill={c} />
      <rect x="8" y="1" width="2" height="2" fill={c} />
      <rect x="4" y="3" width="8" height="7" fill={c} />
      <rect x="3" y="10" width="10" height="4" fill={c} />

      {cat.appearance.pattern !== "solid" && (
        <>
          <rect x="5" y="6" width="1" height="1" fill={mark} opacity={0.85} />
          <rect x="9" y="7" width="1" height="1" fill={mark} opacity={0.85} />
          {(cat.appearance.pattern === "striped" || cat.appearance.pattern === "calico") && (
            <>
              <rect x="7" y="4" width="1" height="4" fill={mark} opacity={0.75} />
              <rect x="10" y="4" width="1" height="4" fill={mark} opacity={0.75} />
            </>
          )}
        </>
      )}

      <rect className="cat-eye" x="6" y="6" width="1" height="1" fill={eye} />
      <rect className="cat-eye" x="9" y="6" width="1" height="1" fill={eye} />
      <rect x="7" y="8" width="2" height="1" fill="#ffb6c1" />
      <rect className="cat-tail" x="13" y="10" width="2" height="1" fill={c} />
      <rect className="cat-tail" x="14" y="9" width="1" height="1" fill={c} />

      {!cat.isAlive && <rect x="0" y="0" width="16" height="16" fill="#000000" opacity={0.35} />}
    </svg>
  );
}
