/**
 * src/lib/button-variants.ts
 * ------------------------------------------------------------------
 * Button variants for shadcn/ui pattern.
 */

import { cva, type VariantProps } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-full text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0  disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: 'border border-transparent bg-primary text-primary-foreground hover:border-[#A8CDD2] hover:bg-[#D7ECEF] hover:text-[#072027] active:bg-[#A8CDD2] active:text-[#072027] dark:hover:bg-[#123F46] dark:hover:text-[#EAF3F1] dark:active:bg-[#0A2A30] dark:active:text-[#EAF3F1] dark:hover:border-[#33555C]',
        // Intent buttons rest NEUTRAL (soft border, ink text) and only tint on
        // hover: light green for confirm/approve, light red for reject/deactivate.
        // (Standing request: color appears on hover only, never constantly.)
        positive:
          'border border-[#123F46]/30 bg-transparent text-[#123F46] hover:border-[#22C55E] hover:bg-[#4ADE80] hover:text-[#052E16] active:bg-[#22C55E] active:text-[#052E16] dark:border-[#55E6AE]/40 dark:text-[#D7ECEF] dark:hover:border-[#34D399] dark:hover:bg-[#059669] dark:hover:text-white dark:active:bg-[#065F46] dark:active:text-white',
        negative:
          'border border-[#123F46]/30 bg-transparent text-[#123F46] hover:border-[#FCA5A5] hover:bg-[#FEE2E2] hover:text-[#7F1D1D] active:bg-[#FECACA] active:text-[#7F1D1D] dark:border-[#55E6AE]/40 dark:text-[#D7ECEF] dark:hover:border-[#FCA5A5] dark:hover:bg-[#7F1D1D]/50 dark:hover:text-[#FECACA] dark:active:bg-[#7F1D1D]/70 dark:active:text-[#FECACA]',
        dangerOutline: 'border border-[#55E6AE] bg-transparent text-[#55E6AE] hover:border-[#FCA5A5] hover:bg-[#FEE2E2] hover:text-[#7F1D1D] active:bg-[#FECACA] dark:hover:bg-[#7F1D1D]/50 dark:hover:text-[#FECACA] dark:active:bg-[#7F1D1D]/70 dark:active:text-[#FECACA]',
        outline: 'border border-input bg-background hover:border-[#A8CDD2] hover:bg-[#D7ECEF] hover:text-[#072027] active:bg-[#A8CDD2] active:text-[#072027] dark:hover:bg-[#123F46] dark:hover:text-[#EAF3F1] dark:active:bg-[#0A2A30] dark:active:text-[#EAF3F1] dark:hover:border-[#33555C]',
        secondary: 'border border-transparent bg-secondary text-secondary-foreground hover:border-[#A8CDD2] hover:bg-[#D7ECEF] hover:text-[#072027] active:bg-[#A8CDD2] active:text-[#072027] dark:hover:bg-[#123F46] dark:hover:text-[#EAF3F1] dark:active:bg-[#0A2A30] dark:active:text-[#EAF3F1] dark:hover:border-[#33555C]',
        ghost: 'border border-transparent hover:border-[#A8CDD2] hover:bg-[#D7ECEF] hover:text-[#072027] active:bg-[#A8CDD2] active:text-[#072027] dark:hover:bg-[#123F46] dark:hover:text-[#EAF3F1] dark:active:bg-[#0A2A30] dark:active:text-[#EAF3F1] dark:hover:border-[#33555C]',
        link: 'underline-offset-4 hover:underline text-primary',
      },
      size: {
        default: 'h-10 px-6 py-2',
        sm: 'h-9 rounded-full px-3 text-sm font-medium',
        lg: 'h-11 rounded-full px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export type ButtonVariants = VariantProps<typeof buttonVariants>