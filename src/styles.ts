// The panel's notes and toolbar, as plain CSS: the app's Tailwind build never
// scans an extension. `:where()` keeps every rule at zero specificity so a
// theme's stylesheet still wins, and the sizes are core's type tokens, which
// Larger text grows.

import type { UITokens } from "./safelight";

const P = "lut-tools";

export const cls = {
  toolbar: `${P}-toolbar`,
  search: `${P}-search`,
  empty: `${P}-empty`,
  note: `${P}-note`,
  warning: `${P}-warning`,
  name: `${P}-name`,
} as const;

const TRUNCATE = "overflow: hidden; text-overflow: ellipsis; white-space: nowrap;";

export function lutCss(t: UITokens): string {
  return `
:where(.${cls.toolbar}) { margin-bottom: 0.5rem; display: flex; flex-wrap: wrap; gap: 0.25rem; }
:where(.${cls.search}) { margin-bottom: 0.5rem; }
:where(.${cls.name}) { min-width: 0; font-size: ${t.textSm}; color: ${t.textPrimary}; ${TRUNCATE} }
:where(.${cls.empty}) { font-size: ${t.textXs}; color: ${t.textMuted}; }
:where(.${cls.note}) { font-size: ${t.textXs}; line-height: 1.375; color: ${t.textMuted}; }
:where(.${cls.warning}) { border-radius: 0.25rem; background-color: ${t.surface2}; padding: 0.375rem 0.5rem; font-size: ${t.textXs}; line-height: 1.375; color: ${t.textSecondary}; }
`;
}
