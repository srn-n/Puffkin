// Puffkin's own icon set — drawn for this project (no stock icon pack).
// All use currentColor so they follow the theme.

const s = (body, vb = '0 0 32 32') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
  today: s('<path d="M5 15 16 6l11 9"/><path d="M8 13v12.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5V13"/><path d="M16 23.5s-4.2-2.6-4.2-5.3c0-1.6 1.2-2.6 2.4-2.6.8 0 1.4.4 1.8 1 .4-.6 1-1 1.8-1 1.2 0 2.4 1 2.4 2.6 0 2.7-4.2 5.3-4.2 5.3z" fill="currentColor" stroke="none"/>'),
  tracker: s('<rect x="5" y="7" width="22" height="20" rx="6"/><path d="M5 13h22M11 4v5M21 4v5"/><path d="M16 17.2c1.7 2 2.6 3.4 2.6 4.5a2.6 2.6 0 0 1-5.2 0c0-1.1.9-2.5 2.6-4.5z" fill="currentColor" stroke="none"/>'),
  play: s('<path d="M16 5.5c1.6 3 3 4.6 6.2 4.9-2.2 2.3-2.8 4.4-2 7.6-3-1.3-5.3-1.3-8.4 0 .8-3.2.2-5.3-2-7.6 3.2-.3 4.6-1.9 6.2-4.9z"/><path d="M8 26c2.5-2 5-3 8-3s5.5 1 8 3"/>'),
  guide: s('<path d="M16 9c-3-2.4-6.6-3-10-2.4v17c3.4-.6 7 0 10 2.4 3-2.4 6.6-3 10-2.4v-17C22.6 6 19 6.6 16 9z"/><path d="M16 9v17"/><path d="M9.5 13.5c1.5-.2 2.8 0 4 .6M18.5 14c1.2-.6 2.5-.8 4-.6"/>'),
  more: s('<rect x="6" y="6" width="8.5" height="8.5" rx="3"/><rect x="17.5" y="6" width="8.5" height="8.5" rx="3"/><rect x="6" y="17.5" width="8.5" height="8.5" rx="3"/><circle cx="21.75" cy="21.75" r="4.4"/>'),
  settings: s('<path d="M16 5C9.4 5 5 9.8 5 15.6 5 21 9.3 27 14.6 27c2 0 2.4-1.4 1.6-2.8-.9-1.6.2-3.2 2-3.2h3.2C24.6 21 27 18.6 27 15.4 27 9.6 22.2 5 16 5z"/><circle cx="11" cy="13" r="1.8" fill="currentColor"/><circle cx="16.5" cy="10.5" r="1.8" fill="currentColor"/><circle cx="21.5" cy="14" r="1.8" fill="currentColor"/>'),
  bag: s('<path d="M7 11h18l-1.5 14.5a2 2 0 0 1-2 1.5h-11a2 2 0 0 1-2-1.5z"/><path d="M12 11V9a4 4 0 0 1 8 0v2"/><path d="M16 16.5c1.4 1.6 2.1 2.7 2.1 3.6a2.1 2.1 0 0 1-4.2 0c0-.9.7-2 2.1-3.6z" fill="currentColor" stroke="none"/>'),
  left: s('<path d="M19 7l-9 9 9 9"/>'),
  right: s('<path d="M13 7l9 9-9 9"/>'),
  plus: s('<path d="M16 7v18M7 16h18"/>'),
  check: s('<path d="M7 17l6 6 12-13"/>'),
  trash: s('<path d="M7 10h18M12 10V7h8v3M9.5 10l1.2 15a2 2 0 0 0 2 1.8h6.6a2 2 0 0 0 2-1.8L22.5 10"/>'),
  edit: s('<path d="M6 26l1.2-5.2L20.5 7.5a2.4 2.4 0 0 1 3.4 0l.6.6a2.4 2.4 0 0 1 0 3.4L11.2 24.8z"/><path d="M18 10l4 4"/>'),
  drop: s('<path d="M16 5c4.5 5.3 7 9.1 7 12.3A7 7 0 0 1 9 17.3C9 14.1 11.5 10.3 16 5z" fill="currentColor" stroke="none"/>'),
  sun: s('<circle cx="16" cy="16" r="5.5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M7.5 24.5l2-2M22.5 9.5l2-2"/>'),
  moon: s('<path d="M24.5 19.5A10 10 0 0 1 12.5 7.5a10 10 0 1 0 12 12z"/>'),
  heart: s('<path d="M16 26s-10-5.8-10-12.2C6 10.4 8.6 8 11.4 8c2 0 3.6 1 4.6 2.6C17 9 18.6 8 20.6 8 23.4 8 26 10.4 26 13.8 26 20.2 16 26 16 26z"/>'),
  alert: s('<path d="M16 5 3.8 26h24.4z"/><path d="M16 13v6"/><circle cx="16" cy="22.6" r=".6" fill="currentColor"/>'),
  lock: s('<rect x="7" y="14" width="18" height="13" rx="4"/><path d="M11 14v-3.5a5 5 0 0 1 10 0V14"/>'),
  device: s('<rect x="9" y="4" width="14" height="24" rx="4"/><path d="M14 24h4"/>'),
  cloudOff: s('<path d="M9 23h13.5a5 5 0 0 0 1-9.9A7.5 7.5 0 0 0 9.6 11 6 6 0 0 0 9 23z"/><path d="M5 5l22 22"/>'),
  download: s('<path d="M16 5v14M10 13l6 6 6-6M6 25h20"/>'),
  upload: s('<path d="M16 19V5M10 11l6-6 6 6M6 25h20"/>'),
  sparkle: s('<path d="M16 4l2.6 7.4L26 14l-7.4 2.6L16 24l-2.6-7.4L6 14l7.4-2.6z"/>'),
  blanket: s('<path d="M5 9c4-2 18-2 22 0v14c-4 2-18 2-22 0z"/><path d="M5 15c4 1.6 18 1.6 22 0" stroke-dasharray="3 3"/>'),
  cup: s('<path d="M7 12h15v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6z"/><path d="M22 14h1.5a3 3 0 0 1 0 6H22"/><path d="M12 5c-1 1.5 1 2.5 0 4M17 5c-1 1.5 1 2.5 0 4"/>'),
  warm: s('<rect x="8" y="10" width="16" height="17" rx="6"/><path d="M13 6h6v4h-6z"/><path d="M11.5 19c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0"/>'),
  music: s('<path d="M12 23V8l13-3v15"/><circle cx="9" cy="23" r="3"/><circle cx="22" cy="20" r="3"/>'),
  pat: s('<path d="M9 18v-6a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v5c0 5-3.5 8-8 8s-6-1.5-8-4l-3-4a2 2 0 0 1 3-2.5z"/>'),
  breathe: s('<path d="M5 12c4 0 5-3 9-3s4 3 8 3 4-2 5-2M5 18c4 0 5-3 9-3s4 3 8 3 4-2 5-2M5 24c4 0 5-3 9-3s4 3 8 3 4-2 5-2"/>'),
  flower: s('<circle cx="16" cy="6.8" r="3"/><circle cx="21.2" cy="12" r="3"/><circle cx="16" cy="17.2" r="3"/><circle cx="10.8" cy="12" r="3"/><circle cx="16" cy="12" r="2.2" fill="currentColor"/><path d="M16 20.5v7M16 25c-3 0-5-1.5-5-3.5 3 0 5 1.5 5 3.5z"/>'),
  smile: s('<circle cx="16" cy="16" r="11"/><path d="M11.5 18.5c2.5 3 6.5 3 9 0"/><circle cx="12" cy="13" r=".8" fill="currentColor"/><circle cx="20" cy="13" r=".8" fill="currentColor"/>'),
  cramp: s('<path d="M8 10c0-3 3.6-5 8-5s8 2 8 5v6c0 6-3.6 11-8 11s-8-5-8-11z"/><path d="M12 15c1.2-1.6 2.8-1.6 4 0s2.8 1.6 4 0M12 20c1.2-1.6 2.8-1.6 4 0s2.8 1.6 4 0"/>'),
  drops: s('<path d="M11 6c3 3.6 4.6 6.2 4.6 8.4a4.6 4.6 0 0 1-9.2 0C6.4 12.2 8 9.6 11 6z" fill="currentColor" stroke="none"/><path d="M22 13c3 3.6 4.6 6.2 4.6 8.4a4.6 4.6 0 0 1-9.2 0c0-2.2 1.6-4.8 4.6-8.4z" fill="currentColor" stroke="none"/>'),
};

/** Flow glyphs for the logging sheet and calendar. Shape + count, not just colour. */
const D = (x, y, sc = 1) => `<path transform="translate(${x} ${y}) scale(${sc})" d="M0 -7c3 3.6 4.7 6.1 4.7 8.3a4.7 4.7 0 0 1-9.4 0C-4.7 -.9-3 -3.4 0-7z" fill="currentColor"/>`;
export const FLOW_ICON = {
  none: '<svg viewBox="0 0 34 30" aria-hidden="true"><circle cx="17" cy="15" r="9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 3.4"/></svg>',
  spotting: `<svg viewBox="0 0 34 30" aria-hidden="true"><circle cx="13" cy="17" r="2.6" fill="currentColor"/><circle cx="21" cy="13" r="2" fill="currentColor"/></svg>`,
  light: `<svg viewBox="0 0 34 30" aria-hidden="true">${D(17, 15)}</svg>`,
  medium: `<svg viewBox="0 0 34 30" aria-hidden="true">${D(11, 15)}${D(23, 15)}</svg>`,
  heavy: `<svg viewBox="0 0 34 30" aria-hidden="true">${D(8, 17, .85)}${D(17, 12, .85)}${D(26, 17, .85)}</svg>`,
  unlogged: '<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M17 5c4 6 8 10 8 14a8 8 0 0 1-16 0c0-4 4-8 8-14z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 2.6"/></svg>',
};
export const MINI_DROP = '<svg viewBox="0 0 8 9" aria-hidden="true"><path d="M4 .5c2.2 2.5 3.4 4.2 3.4 5.5a3.4 3.4 0 0 1-6.8 0C.6 4.7 1.8 3 4 .5z" fill="currentColor"/></svg>';

/** Larger illustrated badge for guide topics and links. */
export function badge(icon, tone = 'primary') {
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" style="fill:var(--surface2);stroke:var(--line)" stroke-width="2.5"/><circle cx="32" cy="32" r="22" style="fill:none;stroke:var(--stitch)" stroke-width="2" stroke-dasharray="4 4"/><g transform="translate(16 16)" style="color:var(--${tone})">${ICONS[icon].replace('<svg ', '<svg width="32" height="32" ')}</g></svg>`;
}

/** Flower art for the Petal Match game — each has a distinct silhouette and a name. */
export const FLOWERS = {
  tulip: { name: 'Tulip', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68V38" stroke="#4F9A5B" stroke-width="4"/><path d="M30 54c-8-2-12-8-12-12 7 0 11 5 12 12z" fill="#6BB574"/><path d="M16 18l7 6 7-12 7 12 7-6v12c0 8-6 14-14 14s-14-6-14-14z" fill="#F0607E"/></svg>' },
  daisy: { name: 'Daisy', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68V40" stroke="#4F9A5B" stroke-width="4"/><g fill="#fff" stroke="#D9D2C5" stroke-width="1.5">' + Array.from({ length: 10 }, (_, i) => `<ellipse cx="30" cy="12" rx="5" ry="11" transform="rotate(${i * 36} 30 26)"/>`).join('') + '</g><circle cx="30" cy="26" r="7" fill="#FFC93C"/></svg>' },
  bell: { name: 'Bluebell', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68V10c0 0 12 2 14 10" stroke="#4F9A5B" stroke-width="3.5" fill="none"/><path d="M36 22c0-6 6-8 8-8s8 2 8 8v8l-3-2-2 3-3-3-3 3-2-3-3 2z" fill="#6E8EF2"/><path d="M20 36c0-6 6-8 8-8s8 2 8 8v8l-3-2-2 3-3-3-3 3-2-3-3 2z" fill="#6E8EF2" transform="translate(-14 4)"/></svg>' },
  clover: { name: 'Clover', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68c0-12-2-22 0-32" stroke="#3E8A4B" stroke-width="4" fill="none"/><g fill="#5DB86A"><circle cx="30" cy="18" r="10"/><circle cx="19" cy="31" r="10"/><circle cx="41" cy="31" r="10"/></g><path d="M30 18v13M19 31h11M41 31H30" stroke="#3E8A4B" stroke-width="2"/></svg>' },
  sun: { name: 'Sunflower', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68V44" stroke="#4F9A5B" stroke-width="4"/><g fill="#FFB627">' + Array.from({ length: 12 }, (_, i) => `<path d="M30 4l4 12h-8z" transform="rotate(${i * 30} 30 26)"/>`).join('') + '</g><circle cx="30" cy="26" r="11" fill="#8A5A2B"/><circle cx="30" cy="26" r="6" fill="#6B4320"/></svg>' },
  rose: { name: 'Rose', svg: '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68V40" stroke="#4F9A5B" stroke-width="4"/><path d="M30 56l-9-6 9 2z" fill="#6BB574"/><circle cx="30" cy="25" r="17" fill="#D9365E"/><path d="M30 14c6 0 9 5 7 9-2 5-9 6-12 2-2-3 0-7 4-7 3 0 4 3 2 4" stroke="#A31F44" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>' },
};
