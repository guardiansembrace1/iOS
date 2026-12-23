import { useId } from "react";

/**
 * The Guardian's Embrace shield and cross, the same artwork as the app icon
 * (see design/icon-artwork.mjs). Decorative: the name always sits next to it.
 */
export default function ShieldLogo({ className = "h-6 w-auto" }: { className?: string }) {
  // Gradient ids must be unique when the logo appears more than once on a page.
  const id = useId();
  const rim = `${id}-rim`;
  const inner = `${id}-inner`;
  const cross = `${id}-cross`;
  const shield =
    "M 252 230 Q 382 262 512 196 Q 642 262 772 230 L 772 520 C 772 708 650 806 512 870 C 374 806 252 708 252 520 Z";
  const inset = "translate(512 533) scale(.86) translate(-512 -533)";

  return (
    <svg viewBox="244 188 536 690" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset=".35" stopColor="#e2b947" />
          <stop offset=".6" stopColor="#a97f18" />
          <stop offset=".85" stopColor="#f0d27a" />
          <stop offset="1" stopColor="#b8891f" />
        </linearGradient>
        <radialGradient id={inner} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#2a261c" />
          <stop offset="1" stopColor="#0b0a07" />
        </radialGradient>
        <linearGradient id={cross} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".45" stopColor="#e7c25a" />
          <stop offset="1" stopColor="#a87d17" />
        </linearGradient>
      </defs>
      <path d={shield} fill={`url(#${rim})`} />
      <path d={shield} fill={`url(#${inner})`} transform={inset} />
      <path
        d="M 484 318 L 540 318 L 540 400 L 630 400 L 630 452 L 540 452 L 540 720 L 512 772 L 484 720 L 484 452 L 394 452 L 394 400 L 484 400 Z"
        fill={`url(#${cross})`}
      />
    </svg>
  );
}
