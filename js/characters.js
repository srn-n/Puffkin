// Puffkin characters — hand-built SVG so every mate can change
// expression, pose and props without image assets.
//
// renderMate({ species, colors, expr, size, label, prop })
// setExpression(svgEl, expr)
// react(svgEl, kind)

const EYE_L = [78, 100];
const EYE_R = [122, 100];

/* ---------- face parts ---------- */
function eyes(expr, c, species) {
  const col = c.eye;
  const dot = ([x, y], r = 7) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${x + 2.4}" cy="${y - 2.6}" r="${r * 0.34}" fill="${species === 'panda' ? '#2C2C2E' : '#fff'}"/>`;
  const arc = ([x, y]) => `<path d="M${x - 8} ${y + 3} Q${x} ${y - 8} ${x + 8} ${y + 3}" fill="none" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/>`;
  const line = ([x, y]) => `<path d="M${x - 7} ${y + 1} Q${x} ${y + 5} ${x + 7} ${y + 1}" fill="none" stroke="${col}" stroke-width="3.8" stroke-linecap="round"/>`;
  const soft = ([x, y], dir) =>
    `<circle cx="${x}" cy="${y + 1}" r="5.6" fill="${col}"/><circle cx="${x + 2}" cy="${y - 1}" r="1.8" fill="${species === 'panda' ? '#2C2C2E' : '#fff'}"/>` +
    `<path d="M${x - 8} ${y - 11 + (dir > 0 ? 3 : 0)} L${x + 8} ${y - 11 + (dir > 0 ? 0 : 3)}" stroke="${c.line}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>`;
  const squeeze = ([x, y], d) => `<path d="M${x - 7 * d} ${y - 6} L${x + 6 * d} ${y} L${x - 7 * d} ${y + 6}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const heart = ([x, y]) => `<path d="M${x} ${y + 7} c-9 -6 -11 -12 -7 -15 c3 -2 6 -1 7 2 c1 -3 4 -4 7 -2 c4 3 2 9 -7 15z" fill="#F0607E"/>`;
  switch (expr) {
    case 'eep': return squeeze(EYE_L, 1) + squeeze(EYE_R, -1);
    case 'love': return heart(EYE_L) + heart(EYE_R);
    case 'yum': return arc(EYE_L) + arc(EYE_R);
    case 'happy': case 'cheer': return arc(EYE_L) + arc(EYE_R);
    case 'blink': case 'sleepy': return line(EYE_L) + line(EYE_R);
    case 'wow': return dot(EYE_L, 9) + dot(EYE_R, 9);
    case 'wink': return dot(EYE_L) + arc(EYE_R);
    case 'care': return soft(EYE_L, 1) + soft(EYE_R, -1);
    default: return dot(EYE_L) + dot(EYE_R);
  }
}

function mouth(expr, c, species) {
  const y = species === 'puppy' || species === 'teddy' || species === 'deer' ? 126 : 122;
  const ln = c.line;
  if (species === 'cat' && (expr === 'idle' || expr === 'blink' || expr === 'wink')) {
    return `<path d="M90 ${y} Q95 ${y + 6} 100 ${y} Q105 ${y + 6} 110 ${y}" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`;
  }
  switch (expr) {
    case 'eep': return `<path d="M90 ${y + 4} q3 -4 5 0 q3 4 5 0 q3 -4 5 0 q3 4 5 0" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`;
    case 'yum': return `<path d="M90 ${y} Q100 ${y + 12} 110 ${y}" fill="none" stroke="${ln}" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="104" cy="${y + 6}" rx="4" ry="5" fill="#F48AA0"/>`;
    case 'love':
    case 'happy': case 'cheer':
      return `<path d="M88 ${y - 2} Q100 ${y + 16} 112 ${y - 2} Z" fill="${ln}"/><path d="M93 ${y + 5} Q100 ${y + 12} 107 ${y + 5} Q100 ${y + 2} 93 ${y + 5}" fill="#F48AA0"/>`;
    case 'wow': return `<ellipse cx="100" cy="${y + 3}" rx="5" ry="6" fill="${ln}"/>`;
    case 'sleepy': return `<ellipse cx="100" cy="${y + 2}" rx="3.5" ry="3" fill="${ln}"/>`;
    case 'care': return `<path d="M93 ${y + 2} Q100 ${y + 6} 107 ${y + 2}" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`;
    default: return `<path d="M91 ${y} Q100 ${y + 9} 109 ${y}" fill="none" stroke="${ln}" stroke-width="3.2" stroke-linecap="round"/>`;
  }
}

/* ---------- species parts ---------- */
// Each returns { back, head, front, tail, body } SVG fragments.
const SPECIES = {
  panda: (c) => ({
    back: `<g class="m-ear-l"><circle cx="54" cy="48" r="19" fill="${c.fur2}"/></g><g class="m-ear-r"><circle cx="146" cy="48" r="19" fill="${c.fur2}"/></g>`,
    head: `<ellipse cx="100" cy="94" rx="62" ry="56" fill="${c.fur}" stroke="${c.line}" stroke-opacity=".12" stroke-width="2"/>`,
    front: `<ellipse cx="76" cy="100" rx="15" ry="19" transform="rotate(-28 76 100)" fill="${c.fur2}"/><ellipse cx="124" cy="100" rx="15" ry="19" transform="rotate(28 124 100)" fill="${c.fur2}"/>`,
    snout: `<ellipse cx="100" cy="114" rx="7" ry="5" fill="${c.fur2}"/>`,
    // white fur and dark arms make him look slimmer than the others, so his body is a touch rounder
    body: c.fur, limbs: c.fur2, belly: '#F0E9DF', round: 5, edge: ` stroke="${c.line}" stroke-opacity=".12" stroke-width="2"`,
    extra: `<g class="m-leaf"><path d="M150 150 q18 -26 34 -30 q-6 20 -34 30z" fill="${c.prop}"/><path d="M150 150 q14 -14 30 -26" stroke="#4E8A55" stroke-width="2" fill="none"/></g>`,
  }),
  cat: (c) => ({
    back: `<g class="m-ear-l"><path d="M46 66 L56 16 L92 44 Z" fill="${c.fur}" stroke="${c.line}" stroke-opacity=".15" stroke-width="2" stroke-linejoin="round"/><path d="M56 56 L60 30 L80 46Z" fill="${c.inner}"/></g><g class="m-ear-r"><path d="M154 66 L144 16 L108 44 Z" fill="${c.fur}" stroke="${c.line}" stroke-opacity=".15" stroke-width="2" stroke-linejoin="round"/><path d="M144 56 L140 30 L120 46Z" fill="${c.inner}"/></g>`,
    head: `<ellipse cx="100" cy="96" rx="62" ry="54" fill="${c.fur}"/>`,
    front: `<path d="M88 48 q4 10 0 18 M100 46 q3 10 0 20 M112 48 q-4 10 0 18" stroke="${c.fur2}" stroke-width="4" fill="none" stroke-linecap="round"/><g stroke="${c.line}" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"><path d="M50 112 l-16 -3 M50 120 l-16 3"/><path d="M150 112 l16 -3 M150 120 l16 3"/></g>`,
    snout: `<path d="M95 112 h10 l-5 6z" fill="#E77A8C" stroke="#E77A8C" stroke-linejoin="round" stroke-width="2"/>`,
    tail: `<path class="m-tail" d="M140 186 q36 -6 34 -40 q-2 -16 12 -20" stroke="${c.fur2}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    body: c.fur, limbs: c.fur,
  }),
  puppy: (c) => ({
    back: '',
    head: `<ellipse cx="100" cy="94" rx="60" ry="56" fill="${c.fur}"/><ellipse cx="100" cy="118" rx="28" ry="20" fill="${c.inner}"/>`,
    front: `<g class="m-ears"><g class="m-ear-l"><ellipse cx="46" cy="94" rx="17" ry="36" transform="rotate(16 46 94)" fill="${c.fur2}"/></g><g class="m-ear-r"><ellipse cx="154" cy="94" rx="17" ry="36" transform="rotate(-16 154 94)" fill="${c.fur2}"/></g></g><ellipse cx="124" cy="80" rx="13" ry="11" fill="${c.fur2}" opacity=".35"/>`,
    snout: `<ellipse cx="100" cy="112" rx="9" ry="6.5" fill="${c.line}"/><circle cx="97" cy="110" r="2" fill="#fff" opacity=".7"/>`,
    tail: `<path class="m-tail" d="M140 180 q22 -8 22 -30" stroke="${c.fur2}" stroke-width="11" fill="none" stroke-linecap="round"/>`,
    body: c.fur, limbs: c.fur2,
  }),
  deer: (c) => ({
    back: `<g class="m-antlers"><g stroke="${c.fur2}" stroke-width="6" stroke-linecap="round" fill="none"><path d="M76 46 q-6 -18 -18 -26 M68 32 q-12 -2 -18 4"/><path d="M124 46 q6 -18 18 -26 M132 32 q12 -2 18 4"/></g><g class="m-flowers"><g class="m-flower" style="transform-origin:58px 20px"><circle cx="58" cy="20" r="7" fill="${c.prop}"/><circle cx="58" cy="20" r="3" fill="#FFE27A"/></g><g class="m-flower" style="transform-origin:142px 20px"><circle cx="142" cy="20" r="7" fill="${c.prop}"/><circle cx="142" cy="20" r="3" fill="#FFE27A"/></g><g class="m-flower" style="transform-origin:150px 36px"><circle cx="150" cy="36" r="5" fill="#BFE3B0"/><circle cx="150" cy="36" r="2" fill="#FFE27A"/></g></g></g><g class="m-ear-l"><ellipse cx="40" cy="82" rx="22" ry="10" transform="rotate(-24 40 82)" fill="${c.fur}"/><ellipse cx="42" cy="82" rx="12" ry="5" transform="rotate(-24 42 82)" fill="${c.inner}"/></g><g class="m-ear-r"><ellipse cx="160" cy="82" rx="22" ry="10" transform="rotate(24 160 82)" fill="${c.fur}"/><ellipse cx="158" cy="82" rx="12" ry="5" transform="rotate(24 158 82)" fill="${c.inner}"/></g>`,
    head: `<ellipse cx="100" cy="94" rx="56" ry="56" fill="${c.fur}"/><ellipse cx="100" cy="122" rx="26" ry="18" fill="${c.inner}"/>`,
    front: `<g fill="${c.inner}" opacity=".9"><circle cx="88" cy="62" r="4"/><circle cx="104" cy="56" r="3.2"/><circle cx="116" cy="66" r="3.6"/></g>`,
    snout: `<ellipse cx="100" cy="114" rx="7" ry="5" fill="${c.line}"/>`,
    body: c.fur, limbs: c.fur2,
  }),
  teddy: (c) => ({
    back: `<g class="m-ear-l"><circle cx="52" cy="50" r="20" fill="${c.fur}"/><circle cx="52" cy="50" r="10" fill="${c.inner}"/></g><g class="m-ear-r"><circle cx="148" cy="50" r="20" fill="${c.fur}"/><circle cx="148" cy="50" r="10" fill="${c.inner}"/></g>`,
    head: `<ellipse cx="100" cy="94" rx="60" ry="56" fill="${c.fur}"/><ellipse cx="100" cy="120" rx="26" ry="19" fill="${c.inner}"/>`,
    front: `<path d="M130 58 l10 8 M138 56 l-6 12" stroke="${c.inner}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
    snout: `<path d="M92 110 q8 -6 16 0 q-2 8 -8 9 q-6 -1 -8 -9z" fill="${c.line}"/>`,
    body: c.fur, limbs: c.fur2, belly: c.inner,
  }),
  bunny: (c) => ({
    back: `<g class="m-ears"><g class="m-ear-l" style="transform-origin:78px 56px"><ellipse cx="78" cy="22" rx="15" ry="40" fill="${c.fur}"/><ellipse cx="78" cy="24" rx="7" ry="28" fill="${c.inner}"/></g><g class="m-ear-r" style="transform-origin:122px 56px"><path d="M122 56 q4 -40 8 -50 q14 -10 18 6 q-6 22 -26 44z" fill="${c.fur}"/><path d="M126 46 q4 -26 8 -34 q8 -4 9 4 q-5 16 -17 30z" fill="${c.inner}"/></g></g>`,
    head: `<ellipse cx="100" cy="96" rx="60" ry="54" fill="${c.fur}" stroke="${c.fur2}" stroke-width="2.5"/>`,
    front: '',
    snout: `<path d="M96 111 h8 l-4 4z" fill="#E98AA6" stroke="#E98AA6" stroke-width="2" stroke-linejoin="round"/>`,
    teeth: true,
    body: c.fur, limbs: c.fur2,
    tail: `<circle class="m-tail" cx="146" cy="196" r="12" fill="${c.fur}" stroke="${c.fur2}" stroke-width="2"/>`,
  }),
  fox: (c) => ({
    back: `<g class="m-ear-l"><path d="M44 70 L50 14 L92 46 Z" fill="${c.fur}"/><path d="M50 14 L48 34 L62 28Z" fill="${c.fur2}"/><path d="M56 56 L58 32 L80 46Z" fill="${c.inner}" opacity=".8"/></g><g class="m-ear-r"><path d="M156 70 L150 14 L108 46 Z" fill="${c.fur}"/><path d="M150 14 L152 34 L138 28Z" fill="${c.fur2}"/><path d="M144 56 L142 32 L120 46Z" fill="${c.inner}" opacity=".8"/></g>`,
    head: `<ellipse cx="100" cy="94" rx="62" ry="54" fill="${c.fur}"/><path d="M40 104 q30 6 60 34 q30 -28 60 -34 q-6 42 -60 46 q-54 -4 -60 -46z" fill="${c.inner}"/>`,
    front: '',
    snout: `<ellipse cx="100" cy="114" rx="7" ry="5" fill="${c.fur2}"/>`,
    tail: `<g class="m-tail"><path d="M132 196 q56 4 50 -52 q-2 -12 -12 -18 q8 34 -42 46z" fill="${c.fur}"/><path d="M170 126 q12 8 12 22 q-10 -2 -18 -12z" fill="${c.inner}"/></g>`,
    body: c.fur, limbs: c.fur2, belly: c.inner,
  }),
  hedgehog: (c) => {
    // a halo of soft spines behind the face
    let sp = '';
    for (let i = 0; i < 15; i++) {
      const a = (-200 + i * (220 / 14)) * (Math.PI / 180);
      const x1 = 100 + Math.cos(a) * 56, y1 = 96 + Math.sin(a) * 52;
      const x2 = 100 + Math.cos(a + 0.12) * 80, y2 = 96 + Math.sin(a + 0.12) * 74;
      const x3 = 100 + Math.cos(a + 0.24) * 56, y3 = 96 + Math.sin(a + 0.24) * 52;
      sp += `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} `;
    }
    return {
      back: `<g class="m-spines" style="transform-origin:100px 100px"><path d="${sp}Z" fill="${c.fur2}" stroke="${c.fur2}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="100" cy="90" rx="70" ry="60" fill="${c.fur2}"/></g><g class="m-rose" style="transform-origin:146px 40px"><circle cx="146" cy="40" r="11" fill="${c.prop}"/><path d="M140 40 q6 -8 12 0 q-6 6 -12 0" fill="#fff" opacity=".45"/><path d="M134 50 q-6 4 -4 10 q6 -2 8 -8z" fill="#9FD5A1"/></g>`,
      head: `<ellipse cx="100" cy="102" rx="54" ry="48" fill="${c.fur}"/>`,
      front: '',
      snout: `<ellipse cx="100" cy="114" rx="6" ry="4.5" fill="${c.line}"/>`,
      body: c.fur2, limbs: c.fur2, belly: c.fur,
    };
  },
};

/* ---------- props held / shown ---------- */
const PROPS = {
  book: () => `<g><path d="M70 170 q15 -8 30 0 v28 q-15 -8 -30 0z" fill="#8FB9E8" stroke="#5C88BF" stroke-width="2"/><path d="M100 170 q15 -8 30 0 v28 q-15 -8 -30 0z" fill="#F7B6CC" stroke="#D9849F" stroke-width="2"/><path d="M78 178 h14 M108 178 h14 M78 185 h12 M108 185 h12" stroke="#fff" stroke-width="2"/></g>`,
  can: () => `<g><path d="M78 172 h34 l-4 26 h-26z" fill="#7FC4B8" stroke="#4E968A" stroke-width="2.5" stroke-linejoin="round"/><path d="M112 178 l20 -12" stroke="#4E968A" stroke-width="5" stroke-linecap="round"/><path d="M84 172 q11 -12 22 0" fill="none" stroke="#4E968A" stroke-width="3"/><circle cx="136" cy="168" r="2.5" fill="#8FC9F2"/><circle cx="140" cy="175" r="2" fill="#8FC9F2"/></g>`,
  heart: (c) => `<path d="M100 172 c-8 -12 -26 -6 -22 6 c3 9 22 18 22 18 s19 -9 22 -18 c4 -12 -14 -18 -22 -6z" fill="${c.inner === '#FFFFFF' ? '#F4A9B8' : '#F48AA0'}" stroke="#fff" stroke-width="2"/>`,
  cup: () => `<g><rect x="84" y="164" width="32" height="26" rx="8" fill="#FFF7EE" stroke="#C98B6B" stroke-width="2.5"/><path d="M116 170 q12 0 10 10 q-2 6 -10 6" fill="none" stroke="#C98B6B" stroke-width="3"/><path class="m-steam" d="M94 158 q-4 -6 0 -12 M106 158 q-4 -6 0 -12" stroke="#C9B3A6" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
  blanket: () => `<path d="M48 168 q52 -18 104 0 l4 44 q-56 10 -112 0z" fill="#F7C9D3" stroke="#E79AAE" stroke-width="2.5"/><path d="M58 182 h84 M56 196 h88" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" opacity=".8"/>`,
  warm: () => `<g><rect x="80" y="168" width="40" height="30" rx="12" fill="#FF9C8A" stroke="#E46F5E" stroke-width="2.5"/><rect x="94" y="160" width="12" height="10" rx="3" fill="#E46F5E"/><path d="M90 182 q5 -5 10 0 q5 5 10 0" stroke="#fff" stroke-width="2.5" fill="none"/></g>`,
  flower: (c) => `<g><path d="M100 196 v-22" stroke="#5F9E63" stroke-width="3.5"/><circle cx="100" cy="166" r="9" fill="${c.inner}"/><g fill="#F48AA0"><circle cx="100" cy="155" r="7"/><circle cx="111" cy="166" r="7"/><circle cx="100" cy="177" r="7"/><circle cx="89" cy="166" r="7"/></g><circle cx="100" cy="166" r="5" fill="#FFD75E"/></g>`,
};

/* ---------- dress-up accessories ---------- */
export const OUTFIT = {
  hat: {
    none: { name: 'None', emoji: '🚫' },
    bow: { name: 'Bow', emoji: '🎀', svg: () => `<g class="acc-hat"><path d="M128 44 l-16 -12 v24z M128 44 l16 -12 v24z" fill="#F0607E" stroke="#C8405C" stroke-width="2" stroke-linejoin="round"/><circle cx="128" cy="44" r="6" fill="#FF8FA8" stroke="#C8405C" stroke-width="2"/></g>` },
    crown: { name: 'Flower crown', emoji: '🌸', svg: () => `<g class="acc-hat">${[[58, 60, '#F7A1C4'], [72, 48, '#FFD467'], [88, 42, '#BBA9FF'], [104, 40, '#F7A1C4'], [120, 43, '#9FD5A1'], [134, 50, '#FFD467'], [145, 62, '#BBA9FF']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${c}" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join('')}</g>` },
    beret: { name: 'Beret', emoji: '🎨', svg: () => `<g class="acc-hat"><ellipse cx="96" cy="42" rx="44" ry="15" transform="rotate(-8 96 42)" fill="#D64563"/><circle cx="96" cy="26" r="5" fill="#D64563"/></g>` },
    party: { name: 'Party hat', emoji: '🥳', svg: () => `<g class="acc-hat"><path d="M100 0 L124 46 H76 Z" fill="#8FB9E8" stroke="#5C88BF" stroke-width="2" stroke-linejoin="round"/><path d="M92 16 l18 8 M84 32 l28 10" stroke="#FFD467" stroke-width="4"/><circle cx="100" cy="0" r="7" fill="#F7A1C4"/></g>` },
    chef: { name: 'Chef hat', emoji: '👩‍🍳', lv: 2, svg: () => `<g class="acc-hat"><path d="M76 46 h48 v-8 h-48z" fill="#fff" stroke="#D6D0C4" stroke-width="2"/><path d="M78 40 c-14 -2 -14 -22 2 -22 c2 -12 18 -14 22 -4 c6 -10 22 -6 20 6 c14 0 14 20 0 20z" fill="#fff" stroke="#D6D0C4" stroke-width="2"/></g>` },
    stars: { name: 'Crown of stars', emoji: '🌟', lv: 8, svg: () => `<g class="acc-hat" fill="#FFD467" stroke="#D9A72E" stroke-width="2" stroke-linejoin="round">${[[66, 48], [83, 36], [100, 30], [117, 36], [134, 48]].map(([x, y]) => `<path d="M${x} ${y - 9} l2.8 5.8 6.4.9 -4.6 4.5 1.1 6.3 -5.7 -3 -5.7 3 1.1 -6.3 -4.6 -4.5 6.4 -.9z"/>`).join('')}</g>` },
    tiara: { name: 'Tiara', emoji: '👑', svg: () => `<g class="acc-hat"><path d="M70 48 L76 26 L88 40 L100 20 L112 40 L124 26 L130 48 Z" fill="#FFD467" stroke="#D9A72E" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="36" r="4" fill="#F0607E"/></g>` },
  },
  glasses: {
    none: { name: 'None', emoji: '🚫' },
    round: { name: 'Round', emoji: '👓', svg: () => `<g class="acc-glasses" fill="none" stroke="#3A2A2A" stroke-width="3"><circle cx="78" cy="100" r="14"/><circle cx="122" cy="100" r="14"/><path d="M92 100 q8 -6 16 0"/></g>` },
    heart: { name: 'Hearts', emoji: '💗', svg: () => `<g class="acc-glasses"><path d="M78 114 c-16 -10 -18 -20 -11 -25 c5 -3 9 -1 11 3 c2 -4 6 -6 11 -3 c7 5 5 15 -11 25z M122 114 c-16 -10 -18 -20 -11 -25 c5 -3 9 -1 11 3 c2 -4 6 -6 11 -3 c7 5 5 15 -11 25z" fill="#FF8FA8" fill-opacity=".55" stroke="#E0506E" stroke-width="2.5"/><path d="M89 98 h22" stroke="#E0506E" stroke-width="2.5"/></g>` },
    star: { name: 'Stars', emoji: '⭐', svg: () => `<g class="acc-glasses" fill="#FFD467" fill-opacity=".6" stroke="#D9A72E" stroke-width="2.5" stroke-linejoin="round">${[78, 122].map((x) => `<path d="M${x} 85 l4.4 9.2 10 1.2 -7.4 6.8 2 9.8 -9 -5 -9 5 2 -9.8 -7.4 -6.8 10 -1.2z"/>`).join('')}<path d="M92 99 h16" fill="none"/></g>` },
    galaxy: { name: 'Starry specs', emoji: '🔭', lv: 3, svg: () => `<g class="acc-glasses"><circle cx="78" cy="100" r="14" fill="#4B47A3" fill-opacity=".55" stroke="#2B2B5C" stroke-width="3"/><circle cx="122" cy="100" r="14" fill="#4B47A3" fill-opacity=".55" stroke="#2B2B5C" stroke-width="3"/><path d="M92 100 q8 -6 16 0" fill="none" stroke="#2B2B5C" stroke-width="3"/><g fill="#FFF3B0"><circle cx="72" cy="96" r="2"/><circle cx="83" cy="104" r="1.5"/><circle cx="117" cy="95" r="1.5"/><circle cx="127" cy="104" r="2"/></g></g>` },
    sunnies: { name: 'Sunnies', emoji: '😎', svg: () => `<g class="acc-glasses"><rect x="62" y="90" width="32" height="20" rx="9" fill="#2B2B33"/><rect x="106" y="90" width="32" height="20" rx="9" fill="#2B2B33"/><path d="M94 98 h12" stroke="#2B2B33" stroke-width="3"/><path d="M68 95 l6 -2" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>` },
  },
  neck: {
    none: { name: 'None', emoji: '🚫' },
    scarf: { name: 'Scarf', emoji: '🧣', svg: () => `<g class="acc-neck"><path d="M62 146 q38 16 76 0 l2 12 q-40 16 -80 0z" fill="#E86A5C"/><path d="M120 156 l6 28 h-12 l-4 -24z" fill="#E86A5C"/><path d="M70 152 h60" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5"/></g>` },
    bowtie: { name: 'Bow tie', emoji: '🎩', svg: () => `<g class="acc-neck"><path d="M100 156 l-18 -10 v20z M100 156 l18 -10 v20z" fill="#4B47A3"/><circle cx="100" cy="156" r="5" fill="#6E6AD0"/></g>` },
    pearls: { name: 'Pearls', emoji: '📿', svg: () => `<g class="acc-neck" fill="#FFFDF7" stroke="#E2D6C3" stroke-width="1.5">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.15 + i * 0.0875); return `<circle cx="${(100 - Math.cos(a) * 40).toFixed(1)}" cy="${(146 + Math.sin(a) * 14).toFixed(1)}" r="4.5"/>`; }).join('')}</g>` },
    cape: { name: 'Hero cape', emoji: '🦸', lv: 5, svg: () => `<g class="acc-neck"><path d="M64 148 q36 10 72 0 l14 60 q-50 12 -100 0z" fill="#E0506E" opacity=".9"/><circle cx="100" cy="154" r="6" fill="#FFD467"/></g>` },
    rainbow: { name: 'Rainbow scarf', emoji: '🌈', lv: 10, svg: () => `<g class="acc-neck">${['#F0607E', '#FFB627', '#FFD467', '#6BB574', '#6E8EF2', '#BBA9FF'].map((c, i) => `<path d="M${62 + i} ${146 + i * 2.2} q${38 - i} 14 ${76 - i * 2} 0" stroke="${c}" stroke-width="3" fill="none"/>`).join('')}</g>` },
    bandana: { name: 'Bandana', emoji: '🔺', svg: () => `<g class="acc-neck"><path d="M64 146 q36 10 72 0 l-36 28z" fill="#3E9C8F"/><circle cx="88" cy="154" r="2.5" fill="#fff"/><circle cx="104" cy="160" r="2.5" fill="#fff"/><circle cx="114" cy="152" r="2.5" fill="#fff"/></g>` },
  },
  glam: {
    none: { name: 'Natural', emoji: '🌿' },
    rosy: { name: 'Rosy blush', emoji: '🌹', blush: '#FF7FA3' },
    peach: { name: 'Peach glow', emoji: '🍑', blush: '#FFAA80' },
    freckles: { name: 'Freckles', emoji: '✨', svg: (c) => `<g class="acc-glam" fill="${c.line}" opacity=".45">${[[58, 112], [64, 118], [70, 112], [130, 112], [136, 118], [142, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>` },
    glitter: { name: 'Glitter', emoji: '🪩', lv: 6, svg: () => `<g class="acc-glam">${[[54, 108, '#FF8FA8'], [62, 120, '#BBA9FF'], [140, 108, '#FFD467'], [146, 120, '#8FD3F5'], [70, 128, '#FFD467'], [132, 128, '#FF8FA8']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`).join('')}</g>`, blush: '#FF9EC2' },
    sparkle: { name: 'Sparkles', emoji: '💫', svg: () => `<g class="acc-glam" fill="#FFD467">${[[50, 104], [150, 104], [142, 128]].map(([x, y]) => `<path d="M${x} ${y - 6} l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z"/>`).join('')}</g>` },
  },
};

const accessory = (part, outfit, c) => {
  const item = outfit && OUTFIT[part][outfit[part]];
  return item && item.svg ? item.svg(c) : '';
};

/* ---------- assemble ---------- */
export function mateSVG({ species = 'panda', colors, expr = 'idle', label = '', prop = '', cls = '', tid = '', outfit = null }) {
  const glam = outfit && OUTFIT.glam[outfit.glam];
  const c = glam && glam.blush ? { ...colors, blush: glam.blush } : colors;
  const s = SPECIES[species](c);
  const belly = s.belly || c.inner;
  const r = s.round || 0;
  const teeth = s.teeth ? `<rect x="96" y="124" width="8" height="7" rx="2" fill="#fff" stroke="${c.line}" stroke-opacity=".3"/>` : '';
  return `
<svg class="mate mate--${species} ${cls}" viewBox="0 0 200 220" role="img" aria-label="${label}" data-expr="${expr}" data-species="${species}" data-tid="${tid}"${label ? '' : ' aria-hidden="true"'}>
  <g class="m-all">
    <ellipse class="m-shadow" cx="100" cy="214" rx="56" ry="6" fill="#000" opacity=".10"/>
    ${s.tail || ''}
    <g class="m-body">
      <ellipse cx="100" cy="178" rx="${44 + r}" ry="${36 + r / 5}" fill="${s.body}"${s.edge || ''}/>
      <ellipse class="m-belly" cx="100" cy="184" rx="${26 + r}" ry="${22 + r * 0.8}" fill="${belly}" opacity=".9"/>
      <g class="m-foot m-foot-l"><ellipse cx="78" cy="210" rx="14" ry="8" fill="${s.limbs}"/></g>
      <g class="m-foot m-foot-r"><ellipse cx="122" cy="210" rx="14" ry="8" fill="${s.limbs}"/></g>
    </g>
    <g class="m-arm m-arm-l"><ellipse cx="${62 - r}" cy="172" rx="11" ry="18" transform="rotate(20 ${62 - r} 172)" fill="${s.limbs}"/></g>
    <g class="m-arm m-arm-r"><ellipse cx="${138 + r}" cy="172" rx="11" ry="18" transform="rotate(-20 ${138 + r} 172)" fill="${s.limbs}"/></g>
    ${accessory('neck', outfit, c)}
    <g class="m-prop">${prop && PROPS[prop] ? PROPS[prop](c) : ''}</g>
    <g class="m-head">
      ${s.back}
      ${s.head}
      ${s.front}
      <g class="m-cheeks"><ellipse class="m-cheek-l" cx="64" cy="118" rx="10" ry="6" fill="${c.blush}" opacity=".75"/><ellipse class="m-cheek-r" cx="136" cy="118" rx="10" ry="6" fill="${c.blush}" opacity=".75"/></g>
      <g class="m-eyes">${eyes(expr, c, species)}</g>
      <g class="m-nose">${s.snout}</g>
      <g class="m-mouth">${mouth(expr, c, species)}</g>
      ${teeth}
      ${accessory('glam', outfit, c)}
      ${accessory('glasses', outfit, c)}
      ${accessory('hat', outfit, c)}
    </g>
    ${s.extra || ''}
    <g class="m-fx" aria-hidden="true"></g>
  </g>
</svg>`;
}

export function setExpression(svg, expr, colors) {
  if (!svg) return;
  const species = svg.dataset.species;
  svg.dataset.expr = expr;
  const e = svg.querySelector('.m-eyes');
  const m = svg.querySelector('.m-mouth');
  if (e) e.innerHTML = eyes(expr, colors, species);
  if (m) m.innerHTML = mouth(expr, colors, species);
}

export function setProp(svg, prop, colors) {
  const g = svg && svg.querySelector('.m-prop');
  if (g) g.innerHTML = prop && PROPS[prop] ? PROPS[prop](colors) : '';
}

/** Play a one-shot reaction class. Returns a promise when finished. */
export function react(svg, kind) {
  return new Promise((resolve) => {
    if (!svg) return resolve();
    const root = document.documentElement;
    if (root.dataset.motionResolved === 'minimal' || root.dataset.vibe === 'simple') return resolve();
    if (root.dataset.vibe === 'hybrid') kind = 'nod'; // balanced: one calm little nod
    const cls = `r-${kind}`;
    svg.classList.remove(cls);
    // force reflow so the animation can restart
    void svg.getBoundingClientRect();
    svg.classList.add(cls);
    const done = () => { svg.classList.remove(cls); resolve(); };
    setTimeout(done, 1100);
  });
}

/** Little floating hearts / notes / sparkles inside the SVG. */
export function burst(svg, kind = 'heart', n = 3) {
  const root = document.documentElement;
  if (!svg || root.dataset.motionResolved === 'minimal' || root.dataset.vibe === 'simple') return;
  if (root.dataset.vibe === 'hybrid') n = 1;
  const fx = svg.querySelector('.m-fx');
  if (!fx) return;
  const shapes = {
    heart: (x, y) => `<path d="M${x} ${y} c-4 -6 -13 -3 -11 3 c1.5 4.5 11 9 11 9 s9.5 -4.5 11 -9 c2 -6 -7 -9 -11 -3z" fill="#F48AA0"/>`,
    note: (x, y) => `<g fill="#8E7CC3"><ellipse cx="${x}" cy="${y + 10}" rx="5" ry="4"/><rect x="${x + 3.5}" y="${y - 6}" width="2.5" height="16"/><path d="M${x + 6} ${y - 6} q8 2 6 10" stroke="#8E7CC3" stroke-width="2.5" fill="none"/></g>`,
    spark: (x, y) => `<path d="M${x} ${y - 9} l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6z" fill="#FFD75E"/>`,
    z: (x, y) => `<text x="${x}" y="${y}" font-family="Fredoka, sans-serif" font-size="18" font-weight="700" fill="#8E9BC9">z</text>`,
  };
  for (let i = 0; i < n; i++) {
    const x = 60 + Math.random() * 80;
    const y = 40 + Math.random() * 30;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'm-float');
    g.style.animationDelay = `${i * 140}ms`;
    g.innerHTML = shapes[kind](x, y);
    fx.appendChild(g);
    setTimeout(() => g.remove(), 1800 + i * 140);
  }
}

/* ---------- which body part was touched? ---------- */
// Works in the mate's own 200×220 drawing space, so it's the same at every size.
const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const inTri = (x, y, [ax, ay], [bx, by], [cx, cy]) => {
  const d = (px, py, qx, qy, rx, ry) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const d1 = d(x, y, ax, ay, bx, by), d2 = d(x, y, bx, by, cx, cy), d3 = d(x, y, cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
const EARS = {
  panda: (x, y) => (inE(x, y, 54, 48, 24, 24) ? 'l' : inE(x, y, 146, 48, 24, 24) ? 'r' : ''),
  teddy: (x, y) => (inE(x, y, 52, 50, 25, 25) ? 'l' : inE(x, y, 148, 50, 25, 25) ? 'r' : ''),
  cat: (x, y) => (inTri(x, y, [40, 70], [55, 8], [96, 44]) ? 'l' : inTri(x, y, [160, 70], [145, 8], [104, 44]) ? 'r' : ''),
  fox: (x, y) => (inTri(x, y, [38, 74], [49, 6], [96, 46]) ? 'l' : inTri(x, y, [162, 74], [151, 6], [104, 46]) ? 'r' : ''),
  bunny: (x, y) => (inE(x, y, 78, 22, 19, 44) ? 'l' : inE(x, y, 134, 28, 20, 34) ? 'r' : ''),
  puppy: (x, y) => (inE(x, y, 46, 94, 20, 40) ? 'l' : inE(x, y, 154, 94, 20, 40) ? 'r' : ''),
  deer: (x, y) => (inE(x, y, 40, 82, 26, 14) || inE(x, y, 64, 28, 22, 22) ? 'l' : inE(x, y, 160, 82, 26, 14) || inE(x, y, 136, 28, 22, 22) ? 'r' : ''),
};
const TAIL = {
  cat: (x, y) => x > 146 && x < 194 && y > 118 && y < 194,
  fox: (x, y) => x > 142 && x < 190 && y > 118 && y < 204,
  puppy: (x, y) => x > 140 && x < 170 && y > 144 && y < 188,
  bunny: (x, y) => inE(x, y, 146, 196, 16, 16),
};

/** Returns { part, side } for a screen point on a mate, or null when it missed the mate. */
export function partAt(svg, clientX, clientY) {
  if (!svg) return null;
  const r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const x = ((clientX - r.left) / r.width) * 200;
  const y = ((clientY - r.top) / r.height) * 220;
  const sp = svg.dataset.species;
  const lr = (cond) => (cond ? 'l' : 'r');
  if (inE(x, y, 100, 114, 13, 10)) return { part: 'nose' };
  if (inE(x, y, 100, 128, 13, 8)) return { part: 'mouth' };
  if (inE(x, y, 78, 100, 13, 12) || inE(x, y, 122, 100, 13, 12)) return { part: 'eyes', side: lr(x < 100) };
  // cheeks are drawn on top of the puppy's floppy ears, so they win where they overlap
  if (inE(x, y, 62, 118, 15, 11) || inE(x, y, 138, 118, 15, 11)) return { part: 'cheeks', side: lr(x < 100) };
  const ear = EARS[sp] && EARS[sp](x, y);
  if (ear) return { part: 'ears', side: ear };
  if (inE(x, y, 60, 172, 16, 23) || inE(x, y, 140, 172, 16, 23)) return { part: 'arms', side: lr(x < 100) };
  if (inE(x, y, 78, 208, 19, 12) || inE(x, y, 122, 208, 19, 12)) return { part: 'feet', side: lr(x < 100) };
  if (TAIL[sp] && TAIL[sp](x, y)) return { part: 'tail' };
  if (inE(x, y, 100, 94, 64, 58)) return { part: 'head' };
  if (inE(x, y, 100, 180, 46, 38)) return { part: 'belly' };
  return null;
}
