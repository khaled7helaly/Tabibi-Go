/**
 * src/features/profile/pages/StaffProfilePage.tsx
 * ------------------------------------------------------------------
 * Self-profile for the authenticated Admin Console Staff account.
 * Provider professional profiles are separate and remain Provider Portal-owned.
 */

import { Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Navigate } from 'react-router';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RoleBadge } from '@/features/dashboard/components/RoleBadge';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTime, getInitials } from '@/lib/format';
import { ROUTES } from '@/routes/paths';
import { PERMISSION_LABELS, ROLE_LABELS } from '@/types/enums';

function permissionLabel(permission: string): string {
  return PERMISSION_LABELS[permission as keyof typeof PERMISSION_LABELS] ?? permission;
}

export function StaffProfilePage() {
  const { user } = useAuth();

  if (!user) return <Navigate to={ROUTES.login} replace />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Staff Profile</h1>
        <p className="mt-1 text-muted-foreground">
          Account information for the authenticated Staff user.
        </p>
      </div>

      <Alert variant="default" icon={<ShieldCheck className="h-4 w-4" />}>
        <AlertDescription>
          This profile belongs to your Staff account. Provider professional profiles are managed separately by providers through the Provider Portal.
        </AlertDescription>
      </Alert>

      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <span
            aria-hidden="true"
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
          >
            {getInitials(user.name)}
          </span>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-xl font-semibold">{user.name}</h2>
              <RoleBadge role={user.role} />
            </div>
            <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="break-all">{user.email}</span>
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle level={3} className="flex items-center gap-2 text-base">
              <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Account details
            </CardTitle>
            <CardDescription>Identity and account metadata from the Staff model.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Staff ID</dt>
                <dd className="mt-1.5 break-all font-mono text-xs">{user.id}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Role</dt>
                <dd className="mt-1.5 text-sm">{ROLE_LABELS[user.role]}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Status</dt>
                <dd className="mt-1.5">
                  <Badge variant={user.status === 'active' ? 'success' : 'outline'}>
                    {user.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Last sign-in</dt>
                <dd className="mt-1.5 text-sm tabular-nums">
                  {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'First sign-in pending'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Account created</dt>
                <dd className="mt-1.5 text-sm tabular-nums">{formatDateTime(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Last updated</dt>
                <dd className="mt-1.5 text-sm tabular-nums">{formatDateTime(user.updatedAt)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle level={3} className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Access and security
            </CardTitle>
            <CardDescription>Permissions and sign-in protection assigned to this account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h3 className="text-xs font-medium text-muted-foreground">Two-factor authentication</h3>
              <Badge variant={user.mfaEnabled ? 'success' : 'warning'} className="mt-1.5">
                {user.mfaEnabled ? 'Enabled' : 'Not enabled'}
              </Badge>
            </div>
            <div>
              <h3 className="text-xs font-medium text-muted-foreground">Module permissions</h3>
              {user.permissions.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {user.permissions.map((permission) => (
                    <Badge key={permission} variant="secondary">{permissionLabel(permission)}</Badge>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-muted-foreground">No module permissions assigned.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
