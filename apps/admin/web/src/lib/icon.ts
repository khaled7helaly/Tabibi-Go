/**
 * src/lib/icon.ts
 * ------------------------------------------------------------------
 * The one icon scale for the whole console. Icons stay calm and light:
 * three sizes only, thin stroke (enforced globally in global.css via
 * `svg.lucide { stroke-width: 1.5 }`). icon-scale.test.ts fails the build
 * if a lucide icon ships at any other size, so this cannot regress.
 *
 * ICON_SM  14px - dense inline spots (select chevrons, tiny status icons)
 * ICON     16px - the default: nav items, buttons, form fields
 * ICON_LG  20px - rare hero accents (MFA headers, big loading spinners)
 */
export const ICON_SM = 'size-3.5'
export const ICON = 'size-4'
export const ICON_LG = 'size-5'
