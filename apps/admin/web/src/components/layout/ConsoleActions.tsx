/**
 * src/components/layout/ConsoleActions.tsx
 * ------------------------------------------------------------------
 * The action cluster shared by the Home navbar and the dashboard top bar:
 * command-palette trigger, notifications, theme switch, account menu and the
 * primary create action.
 *
 * The Ctrl/Cmd+K shortcut lives in `@/hooks/useCommandPalette`; the caller
 * renders <CommandPalette> with the state it returns.
 */

import { Bell, Plus, Search } from 'lucide-react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { RoleBadge } from '@/features/dashboard/components/RoleBadge'
import {
  CONSOLE_NOTIFICATIONS,
  getUnreadNotificationCount,
} from '@/features/dashboard/services/notifications'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/routes/paths'
import { ROLE_LABELS } from '@/types/enums'

import { ThemeToggle } from './ThemeToggle'

interface ConsoleActionsProps {
  /** Light text / translucent hover, for the transparent bar over the hero. */
  onHero?: boolean
  /** Render the primary create action (default true). */
  showPrimaryAction?: boolean
  onOpenPalette: () => void
  className?: string
}

export function ConsoleActions({
  onHero = false,
  showPrimaryAction = true,
  onOpenPalette,
  className,
}: ConsoleActionsProps) {
  const { user, logout } = useAuth()
  const unread = getUnreadNotificationCount()

  const iconButtonClass = cn(
    'rounded-full',
    onHero && 'text-[var(--hero-fg)] hover:bg-[var(--glass)] hover:text-[var(--hero-fg)]',
  )

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn(iconButtonClass, 'hidden sm:inline-flex')}
        onClick={onOpenPalette}
        aria-label="Search modules"
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Search aria-hidden="true" className="h-4 w-4" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(iconButtonClass, 'relative')}
            aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
          >
            <Bell aria-hidden="true" className="h-4 w-4" />
            {unread > 0 && (
              <span
                aria-hidden="true"
                className="absolute end-2 top-2 h-2 w-2 rounded-full bg-destructive"
              />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {CONSOLE_NOTIFICATIONS.length === 0 && (
            <p className="px-2 py-4 text-center text-sm text-muted-foreground">
              You are all caught up.
            </p>
          )}
          {CONSOLE_NOTIFICATIONS.map((notification) => (
            <DropdownMenuItem key={notification.id} asChild>
              <Link to={notification.href} className="flex-col items-start gap-0.5">
                <span className="text-sm font-medium">{notification.title}</span>
                <span className="text-xs text-muted-foreground">{notification.description}</span>
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ThemeToggle className={cn(onHero && 'text-[var(--hero-fg)] hover:bg-[var(--glass)]')} />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className={cn(
              'h-10 gap-2 rounded-full px-1.5',
              onHero && 'text-[var(--hero-fg)] hover:bg-[var(--glass)] hover:text-[var(--hero-fg)]',
            )}
            aria-label="Account menu"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
            >
              {user?.name?.charAt(0).toUpperCase() ?? '?'}
            </span>
            {user && (
              <span className="hidden text-start leading-tight xl:block">
                <span className="block text-sm font-medium">{user.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {ROLE_LABELS[user.role]}
                </span>
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {user && (
            <>
              <DropdownMenuLabel className="flex flex-col gap-1.5">
                <span>{user.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                <RoleBadge role={user.role} className="w-fit" />
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {/* TODO: no profile route exists yet — wire it when it ships. */}
          <DropdownMenuItem disabled>Profile</DropdownMenuItem>
          {/* TODO: no account-settings route exists yet — wire it when it ships. */}
          <DropdownMenuItem disabled>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void logout()}>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {showPrimaryAction && (
        <Button asChild size="sm" className="ms-1 hidden rounded-full px-4 lg:inline-flex">
          <Link to={ROUTES.finance.topups}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Record top-up
          </Link>
        </Button>
      )}
    </div>
  )
}
