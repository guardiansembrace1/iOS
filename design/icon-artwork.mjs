// Shared shield + cross artwork, drawn on a 1024 box.
export const defs = `
<radialGradient id="bg" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#e6c457"/><stop offset=".6" stop-color="#c9a227"/><stop offset="1" stop-color="#94741a"/></radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".35" stop-color="#e2b947"/><stop offset=".6" stop-color="#a97f18"/><stop offset=".85" stop-color="#f0d27a"/><stop offset="1" stop-color="#b8891f"/></linearGradient>
<linearGradient id="cross" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#e7c25a"/><stop offset="1" stop-color="#a87d17"/></linearGradient>
<radialGradient id="inner" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#2a261c"/><stop offset="1" stop-color="#0b0a07"/></radialGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity=".38"/></filter>`;
const SHIELD = "M 252 230 Q 382 262 512 196 Q 642 262 772 230 L 772 520 C 772 708 650 806 512 870 C 374 806 252 708 252 520 Z";
export const shield = `
<g filter="url(#sh)"><path d="${SHIELD}" fill="url(#rim)"/></g>
<path d="${SHIELD}" fill="url(#inner)" transform="translate(512 533) scale(.86) translate(-512 -533)"/>
<path d="${SHIELD}" fill="none" stroke="#f6dc8c" stroke-opacity=".55" stroke-width="5" transform="translate(512 533) scale(.86) translate(-512 -533)"/>
<g filter="url(#sh)">
  <path d="M 484 318 L 540 318 L 540 400 L 630 400 L 630 452 L 540 452 L 540 720 L 512 772 L 484 720 L 484 452 L 394 452 L 394 400 L 484 400 Z" fill="url(#cross)"/>
</g>`;
