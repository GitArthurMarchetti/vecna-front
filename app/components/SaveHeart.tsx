"use client";

import { useState, type CSSProperties } from "react";

const SPARKS = 8;

export default function SaveHeart({ favorited, size = 14 }: { favorited: boolean; size?: number }) {
  const [prev, setPrev]   = useState(favorited);
  const [burst, setBurst] = useState(0);

  if (prev !== favorited) {
    setPrev(favorited);
    if (favorited) setBurst(burst + 1);
  }

  const bursting = favorited && burst > 0;

  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg key={burst} xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
        className={bursting ? "heart-pop" : undefined}
        fill={favorited ? "#a78bfa" : "none"} stroke={favorited ? "#a78bfa" : "currentColor"}
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
      {bursting && (
        <span key={`burst-${burst}`} aria-hidden className="absolute inset-0 pointer-events-none">
          <span className="heart-ring" />
          {Array.from({ length: SPARKS }, (_, i) => (
            <span key={i} className="heart-spark"
              style={{ "--angle": `${(360 / SPARKS) * i}deg` } as CSSProperties} />
          ))}
        </span>
      )}
    </span>
  );
}
