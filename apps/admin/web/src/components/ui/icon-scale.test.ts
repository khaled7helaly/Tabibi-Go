/**
 * icon-scale.test.ts
 * ------------------------------------------------------------------
 * Guards the central icon scale (src/lib/icon.ts). Every lucide icon in the
 * app must carry an explicit size from the allowed scale - 14px (size-3.5),
 * 16px (size-4/h-4 w-4), or 20px (size-5/h-5 w-5) - so icons stay small,
 * calm and consistent and cannot silently regress to the 24px default.
 */
import { describe, expect, it } from 'vitest'

const SOURCES = import.meta.glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ALLOWED = ['size-3.5', 'size-4', 'size-5', 'h-3.5 w-3.5', 'h-4 w-4', 'h-5 w-5']
const WORD = String.fromCharCode(92) + 'b' // backslash + b, kept out of the source for readability

describe('icon scale', () => {
  it('every lucide icon uses a size from the central scale', () => {
    const offenders: string[] = []
    for (const [file, src] of Object.entries(SOURCES)) {
      if (file.endsWith('.test.tsx')) continue
      const imports = [...src.matchAll(/import \{([^}]+)\} from ['"]lucide-react['"]/gs)]
      if (imports.length === 0) continue
      const icons = imports.flatMap((m) => m[1].split(',').map((x) => x.trim()).filter(Boolean))
      for (const icon of icons) {
        const pattern = new RegExp('<' + icon + WORD + '([^>]*?)/?>', 'gs')
        for (const use of src.matchAll(pattern)) {
          const attrs = use[1]
          if (!ALLOWED.some((size) => attrs.includes(size))) {
            offenders.push(`${file} <${icon}> [${attrs.trim().slice(0, 80)}]`)
          }
        }
      }
    }
    expect(offenders).toEqual([])
  })
})
