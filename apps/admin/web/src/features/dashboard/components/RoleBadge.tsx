/**
 * src/features/dashboard/components/RoleBadge.tsx
 * ------------------------------------------------------------------
 * Role-based visual identity badge for staff display.
 */

import { Crown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { StaffRole } from '@/types/auth'

interface RoleBadgeProps {
  role: StaffRole
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const roleConfig = {
    owner: {
      label: 'Owner',
      variant: 'default' as const,
      accent: 'gold' as const,
      icon: Crown,
    },
    'super-admin': {
      label: 'Super Admin',
      variant: 'secondary' as const,
      accent: 'primary' as const,
      icon: Crown,
    },
    admin: {
      label: 'Admin',
      variant: 'outline' as const,
      accent: 'default' as const,
      icon: Crown,
    },
  }

  const config = roleConfig[role]
  const Icon = config.icon

  return (
    <Badge
      variant={config.variant}
      className={cn(
        'flex items-center gap-1.5 text-xs font-medium',
        role === 'owner' && 'border-primary bg-primary/10 text-primary',
        role === 'super-admin' && 'border-secondary bg-secondary text-secondary-foreground',
        role === 'admin' && 'border-input bg-background text-foreground',
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  )
}