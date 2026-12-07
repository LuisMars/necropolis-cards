/**
 * Screen icons: the engine's Lucide set (web/js/lucide.js) plus the few
 * Lucide icons web-next adds, drawn the same way (24 grid, 2 px stroke,
 * square caps, mitred joins). Decorative by default: the control names it.
 */
import { icon as lucide } from "../../web/js/lucide.js";

const EXTRA = {
  "undo-2": '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  "trash-2": '<path d="M3 6h18"/><path d="M19 6v14H5V6"/><path d="M8 6V4h8v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  share: '<path d="M4 12v8h16v-8"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/>',
  "file-input": '<path d="M14 2H6v20h12V6z"/><path d="M14 2v4h4"/><path d="M8 14h8"/><path d="m13 11 3 3-3 3"/>',
  info: '<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  "list-plus": '<path d="M11 12H3"/><path d="M16 6H3"/><path d="M16 18H3"/><path d="M18 9v6"/><path d="M21 12h-6"/>',
  rows: '<path d="M3 3h18v18H3z"/><path d="M3 12h18"/>',
  lock: '<path d="M5 11h14v10H5z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
};

export function icon(name, opts = {}) {
  if (!EXTRA[name]) return lucide(name, opts);
  const a11y = opts.label
    ? `role="img" aria-label="${String(opts.label).replace(/[&"<>]/g, c => `&#${c.charCodeAt(0)};`)}"`
    : `aria-hidden="true" focusable="false"`;
  return `<svg class="nc-icon nc-icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ` +
    `stroke-linecap="square" stroke-linejoin="miter" ${a11y}>${EXTRA[name]}</svg>`;
}
