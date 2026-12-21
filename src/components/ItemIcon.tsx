import { useState } from 'react';
import { Shield } from 'lucide-react';

const GRADE_RING: Record<string, string> = {
  COMMON: 'border-stone-500',
  RARE: 'border-sky-400',
  EPIC: 'border-purple-400 shadow-[0_0_8px_rgba(192,132,252,0.35)]',
  LEGENDARY: 'border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)]',
  MYTHIC: 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.55)]',
  ANCIENT: 'border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.6)]',
  CELESTIAL: 'border-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.75)]',
};

const SET_FILTER: Record<string, string> = {
  frost: 'hue-rotate-[175deg] saturate-125',
  shadow: 'hue-rotate-[255deg] contrast-115 brightness-90',
  radiance: 'hue-rotate-[35deg] brightness-110 saturate-125',
  berserk: 'hue-rotate-[-18deg] saturate-150 contrast-115',
};

export function ItemIcon({
  src,
  name,
  grade,
  setId,
  className = 'w-12 h-12',
}: {
  src: string;
  name: string;
  grade: string;
  setId?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const ring = GRADE_RING[grade] ?? 'border-stone-600';
  const tint = setId ? (SET_FILTER[setId] ?? '') : '';

  if (!src || failed) {
    return (
      <div className={`${className} rounded-lg border-2 ${ring} bg-[#141210] flex items-center justify-center shrink-0`}>
        <Shield className="w-5 h-5 text-[#d4af37]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-lg border-2 ${ring} ${tint} object-cover shrink-0 bg-[#141210]`}
    />
  );
}
