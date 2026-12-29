// Shared artwork for the HUD, shop and level-up choices.
const paths = {
  bloom: '<path fill="#dc57b1" stroke="#ffbde7" stroke-width="1.5" d="M12 22C6 19 2 17 2 7l6 3q0-5 4-9 4 4 4 9l6-3c0 10-4 12-10 15Z"/><path stroke="#fff" stroke-width="2.5" d="M12 10v7m-3.5-3.5h7"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  rotate: '<path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6m-5 4a8 8 0 0 0 14 3l3-3m0 6v-6h-6"/>',
  coin: '<circle cx="12" cy="12" r="10" fill="#ffad10" stroke="#ffec7f"/><circle cx="12" cy="12" r="7" fill="#ed7a10" stroke="#ffc62f"/><path fill="#fff07e" stroke="none" d="m12 5 4 7-4 7-4-7z"/>',
  trophy: '<path fill="#ffad10" stroke="#ffe47c" d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/>',
  play: '<path fill="currentColor" d="M5 3v18l16-9z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  up: '<path stroke="#60faff" stroke-width="3.5" d="m4 11 8-6 8 6M4 19l8-6 8 6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3l-1 2m0 3v.1"/>',
  gear: '<path d="m10 2-.7 2.6L7 6 4.4 5.4l-2 3.5 2 2v2.3l-2 2 2 3.5 2.6-.6 2.3 1.3L10 22h4l.7-2.6 2.3-1.3 2.6.6 2-3.5-2-2v-2.3l2-2-2-3.5L17 6l-2.3-1.4L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  skull: '<path fill="#eef3ff" stroke="none" fill-rule="evenodd" d="M7 17a10 9 0 1 1 10 0v5h-3v-3h-1v3h-2v-3h-1v3H7zm-1-6a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0m7.4 0a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0"/>',
  hp: '<path fill="#ff4469" stroke="#ff98ac" d="M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z"/><path stroke="white" d="m6 9 1-1"/>',
  dmg: '<path stroke="#ffad39" fill="#f65c24" d="M9 3q8 3 8 10l2-4c7 14-16 18-16 5l3-6 2 5Q12 8 9 3Z"/><path fill="#ffe765" stroke="none" d="M12 12q8 9 0 9t0-9"/>',
  spd: '<path stroke="#56edff" d="m4 20 10-9a6 6 0 0 1 8-6l-4 9-6 1 3 1-2 3zM2 10h6m-7 4h4"/>',
  mag: '<path stroke="#ff738d" stroke-width="5" d="M5 6v7a7 7 0 0 0 14 0V6"/><path stroke="#ecfaff" stroke-width="5" d="M5 5v1m14-1v1"/>',
  xp: '<path stroke="#b792ff" fill="#7443cb" d="M12 6 2 4v14l10 2 10-2V4zM12 6v14"/>',
  blaster: '<path stroke="#84faff" fill="#317bc8" d="M2 6h18v8H9l-2 6H3l2-7H2zM22 8v4M7 9h6"/>',
  multishot: '<path stroke="#ffcf46" stroke-width="3" d="M12 12V3M8 15 3 8m13 7 5-7M12 20v-2"/>',
  ricochet: '<path stroke="#67fbd6" d="M2 3v18M22 20 5 12l15-8m-7-1 7 1-3 7"/>',
  explosive: '<path stroke="#ff944d" fill="#ffcc4f" d="m3 4 6 3 4-6 2 7 7-2-4 7 5 5-8-1-3 6-3-6-8 2 5-7z"/>',
  orbit: '<circle cx="12" cy="12" r="4" fill="#8ef3ff"/><ellipse stroke="#6cdaff" cx="12" cy="12" rx="12" ry="6" transform="rotate(-40 12 12)"/>',
  nova: '<g stroke="#ba9aff"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="11"/></g>',
  chain: '<path stroke="#ffed91" fill="#ffbe22" d="M14 2 4 14h7l-1 8L21 9h-8z"/>',
  haste: '<g stroke="#67fbde"><circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 0v4m0 8 3-4m3-2 2-2"/></g>',
  regen: '<path fill="#36ed9d" stroke="#a7ffcb" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
};
const aliases = { speed: 'spd', magnet: 'mag', vital: 'hp', power: 'dmg' };
export function icon(id) {
  return `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[aliases[id] || id]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
