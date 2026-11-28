/**
 * src/lib/notify.ts
 * ------------------------------------------------------------------
 * The one toast entry point. Durations are short and depend on the type
 * (standing request): success is a quick confirmation, errors stay up long
 * enough to read. Anything fired here follows the active language because
 * callers pass i18n strings. Reduced-motion and rendering are sonner's.
 */
import { toast } from 'sonner'

export const notify = {
  /** Quick confirmation: 3.5s. */
  success: (message: string): void => {
    toast.success(message, { duration: 3500 })
  },
  /** Neutral information: 4s. */
  info: (message: string): void => {
    toast.info(message, { duration: 4000 })
  },
  /** Needs attention but not alarming: 5.5s. */
  warning: (message: string): void => {
    toast.warning(message, { duration: 5500 })
  },
  /** Errors stay longest so they can be read and acted on: 6s. */
  error: (message: string): void => {
    toast.error(message, { duration: 6000 })
  },
}
