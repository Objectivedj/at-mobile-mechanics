const svg = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const ICONS = {
  diagnostics: svg('<circle cx="11" cy="11" r="6.25"/><path d="M16 16.5L20.5 21"/>'),
  oil: svg('<path d="M12 3.2s5 5.6 5 8.8a5 5 0 0 1-10 0c0-3.2 5-8.8 5-8.8z"/>'),
  battery: svg('<rect x="2.5" y="7" width="16" height="10" rx="2"/><path d="M18.5 10H21v4h-2.5"/>'),
  brakes: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.25"/>'),
  electrical: svg('<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8z"/>'),
  ac: svg('<path d="M12 2.5v19M4.8 6.8l14.4 10.4M4.8 17.2 19.2 6.8"/>'),
  steering: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 4.5v6M7.2 17.2 10 13.4M16.8 17.2 14 13.4"/>'),
  transmission: svg('<circle cx="7" cy="8" r="3"/><circle cx="17" cy="16" r="3"/><path d="M9.8 9.2 14 13"/>'),
  exhaust: svg('<path d="M3 15h7.5l2-5H20"/><path d="M16.5 8.2c1.6.8 2.2 2.2.6 3.3"/>'),
  filters: svg('<path d="M4 6h16M6.5 12h11M9 18h6"/>'),
  wrench: svg('<path d="M14.7 6.2a3.8 3.8 0 0 0-5.2 5.1L4 16.8 7.2 20l5.4-5.4a3.8 3.8 0 0 0 5.1-5.2L15 12l-3-3 2.7-2.8z"/>'),
};

export function serviceIcon(id) {
  return ICONS[id] || ICONS.wrench;
}
