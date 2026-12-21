import { useState } from 'react';

const ROLE_BG: Record<string, string> = {
  수호: 'from-[#292018] via-[#1b1612] to-[#0e0c0a]',
  맹장: 'from-[#3a1414] via-[#1f1010] to-[#0e0c0a]',
  기습: 'from-[#112a30] via-[#101c20] to-[#0e0c0a]',
  책사: 'from-[#1e1836] via-[#141122] to-[#0e0c0a]',
  지원: 'from-[#122b1e] via-[#0f1d16] to-[#0e0c0a]',
  변칙: 'from-[#2d172c] via-[#1a101b] to-[#0e0c0a]',
};

export function GeneralPortrait({
  src,
  name,
  hanja,
  grade = 'N',
  role = '맹장',
  className = 'w-16 h-16',
}: {
  src: string;
  name: string;
  hanja: string;
  grade?: string;
  role?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const ringColor =
    grade === 'MR' ? 'border-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.75)]' :
    grade === 'LR' ? 'border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.6)]' :
    grade === 'UR' ? 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.5)]' :
    grade === 'SSR' ? 'border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)]' :
    grade === 'SR' ? 'border-purple-400' :
    grade === 'R' ? 'border-sky-400' : 'border-stone-500';

  if (!src || failed) {
    const bgGrad = ROLE_BG[role] ?? ROLE_BG['맹장'];
    return (
      <div className={`${className} relative rounded-lg border-2 ${ringColor} bg-gradient-to-br ${bgGrad} flex flex-col items-center justify-center shrink-0 overflow-hidden`}>
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,#d4af37_0%,transparent_70%)] pointer-events-none" />
        <span className="relative text-2xl font-black text-[#f3e5c8] drop-shadow leading-none">{hanja}</span>
        <span className="relative text-[9px] text-[#d4af37] mt-0.5 truncate max-w-full px-1">{role}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-lg border-2 ${ringColor} object-cover shrink-0 bg-[#141210]`}
    />
  );
}
