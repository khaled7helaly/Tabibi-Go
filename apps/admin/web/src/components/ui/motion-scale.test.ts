/**
 * motion-scale.test.ts
 * ------------------------------------------------------------------
 * Guards the shared motion tokens defined in global.css (--motion-fast 150ms,
 * --motion-med 240ms, --motion-slow 300ms, --motion-glide 400ms (sidebar
 * expand/collapse track, p28), --motion-ease warm bezier).
 * Component code may only use those durations and that easing, so hovers,
 * presses, entrances and layout moves stay consistent app-wide and cannot
 * drift back to abrupt one-off values. Reduced-motion handling is provided
 * by the motion-safe variant and the media guards in global.css.
 */
import { describe, expect, it } from 'vitest'

const SOURCES = import.meta.glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ALLOWED_DURATIONS = new Set(['150', '200', '240', '300', '400'])
const TOKEN_EASE = 'cubic-bezier(0.22,1,0.36,1)'

describe('motion scale', () => {
  it('only token durations and the shared easing appear in components', () => {
    const offenders: string[] = []
    for (const [file, src] of Object.entries(SOURCES)) {
      if (file.endsWith('.test.tsx')) continue
      for (const m of src.matchAll(/duration-(\d+)\b/g)) {
        if (!ALLOWED_DURATIONS.has(m[1])) offenders.push(`${file} duration-${m[1]}`)
      }
      for (const m of src.matchAll(/duration-\[([^\]]+)\]/g)) {
        offenders.push(`${file} arbitrary duration-[${m[1]}]`)
      }
      for (const m of src.matchAll(/ease-\[([^\]]+)\]/g)) {
        if (m[1] !== TOKEN_EASE) offenders.push(`${file} ease-[${m[1]}]`)
      }
      for (const m of src.matchAll(/animate-\[[^\]]*?_(\d+)ms_/g)) {
        if (!ALLOWED_DURATIONS.has(m[1])) offenders.push(`${file} animate ${m[1]}ms`)
      }
    }
    expect(offenders).toEqual([])
  })
})
