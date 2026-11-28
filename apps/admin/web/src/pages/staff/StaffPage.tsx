/**
 * src/pages/staff/StaffPage.tsx
 * ------------------------------------------------------------------
 * GET /staff — staff management (owner and super-admins). The API only lists
 * staff strictly below the actor's role; every change (create, role,
 * permissions, deactivate/reactivate, MFA reset) re-asks the actor's
 * password. The manage dialog sends the role and permission changes as two
 * calls with the same password when both changed.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { MoneyActionDialog } from '@/components/balance/MoneyActionDialog'
import { FilterTabs, LoadErrorCard } from '@/components/data/list-helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  PERMISSION_AREAS,
  ROLE_RANK,
  useCreateStaffMutation,
  useDeactivateStaffMutation,
  useGetStaffQuery,
  useReactivateStaffMutation,
  useResetStaffMfaMutation,
  useUpdateStaffPermissionsMutation,
  useUpdateStaffRoleMutation,
  type StaffMember,
} from '@/features/staff/staffApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'
import { humanize } from '@/lib/format'
import type { StaffRole } from '@/types/auth'

const TABS = [
  { value: 'active', labelKey: 'staff.statusActive' },
  { value: 'inactive', labelKey: 'staff.statusInactive' },
  { value: 'all', labelKey: 'staff.statusAll' },
]

export function StaffPage() {
  const { t } = useTranslation()
  const { role: actorRole, permissions: actorPermissions } = useAccess()
  const lowerRoles = (['owner', 'super-admin', 'admin'] as StaffRole[]).filter(
    (r) => actorRole !== null && ROLE_RANK[r] < ROLE_RANK[actorRole]
  )
  const grantableAreas = PERMISSION_AREAS.filter(
    (area) => actorRole === 'owner' || actorPermissions.includes(area)
  )

  const [status, setStatus] = useState<'active' | 'inactive' | 'all'>('active')
  const { data, isLoading, isError, refetch } = useGetStaffQuery({ status })

  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [newRole, setNewRole] = useState<StaffRole>('admin')
  const [newAreas, setNewAreas] = useState<string[]>([])

  const [managing, setManaging] = useState<StaffMember | null>(null)
  const [editRole, setEditRole] = useState<StaffRole>('admin')
  const [editAreas, setEditAreas] = useState<string[]>([])

  const [createStaff, { isLoading: creating }] = useCreateStaffMutation()
  const [updateRole] = useUpdateStaffRoleMutation()
  const [updatePermissions] = useUpdateStaffPermissionsMutation()
  const [deactivate] = useDeactivateStaffMutation()
  const [reactivate] = useReactivateStaffMutation()
  const [resetMfa] = useResetStaffMfaMutation()
  const [busy, setBusy] = useState(false)
  const [lifecycle, setLifecycle] = useState<'deactivate' | 'reactivate' | 'resetMfa' | null>(null)

  const toggleArea = (area: string, list: string[], setList: (v: string[]) => void) => {
    setList(list.includes(area) ? list.filter((a) => a !== area) : [...list, area])
  }

  const createValid =
    name.trim().length > 0 &&
    name.trim().length <= 100 &&
    email.trim().length > 3 &&
    password.length >= 10 &&
    password === passwordConfirm &&
    lowerRoles.includes(newRole)

  const submitCreate = async (currentPassword: string) => {
    try {
      await createStaff({
        name: name.trim(),
        email: email.trim(),
        password,
        passwordConfirm,
        role: newRole,
        permissions: newAreas,
        currentPassword,
      }).unwrap()
      notify.success(t('staff.created'))
      setCreateOpen(false)
      setName(''); setEmail(''); setPassword(''); setPasswordConfirm(''); setNewRole('admin'); setNewAreas([])
    } catch (error) {
      notify.error(apiErrorMessage(error, t('staff.actionError')))
    }
  }

  const openManage = (member: StaffMember) => {
    setEditRole(member.role)
    setEditAreas(member.permissions)
    setManaging(member)
  }

  const manageChanged = managing !== null && (editRole !== managing.role || editAreas.join() !== managing.permissions.join())

  const submitManage = async (currentPassword: string) => {
    if (!managing) return
    setBusy(true)
    try {
      if (editRole !== managing.role) {
        await updateRole({ id: managing._id, role: editRole, currentPassword }).unwrap()
      }
      if (editAreas.join() !== managing.permissions.join()) {
        await updatePermissions({ id: managing._id, permissions: editAreas, currentPassword }).unwrap()
      }
      notify.success(t('staff.updated'))
      setManaging(null)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('staff.actionError')))
    } finally {
      setBusy(false)
    }
  }

  const submitLifecycle = async (currentPassword: string, action: 'deactivate' | 'reactivate' | 'resetMfa') => {
    if (!managing) return
    setBusy(true)
    try {
      if (action === 'deactivate') await deactivate({ id: managing._id, currentPassword }).unwrap()
      if (action === 'reactivate') await reactivate({ id: managing._id, currentPassword }).unwrap()
      if (action === 'resetMfa') await resetMfa({ id: managing._id, currentPassword }).unwrap()
      notify.success(t(`staff.${action}Done`))
      setLifecycle(null)
      setManaging(null)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('staff.actionError')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('staff.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('staff.description')}</p>
        </div>
        {lowerRoles.length > 0 && <Button onClick={() => setCreateOpen(true)}>{t('staff.newStaff')}</Button>}
      </div>

      <FilterTabs tabs={TABS} value={status} onChange={(v) => setStatus(v as never)} label={t('staff.statusLabel')} />

      {isError && <LoadErrorCard onRetry={() => void refetch()} />}

      {isLoading && (
        <Card aria-busy="true">
          <CardContent className="p-6">
            <div className="h-40 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      )}

      {data && (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('staff.colName')}</TableHead>
                <TableHead>{t('staff.colEmail')}</TableHead>
                <TableHead>{t('staff.colRole')}</TableHead>
                <TableHead>{t('staff.colPermissions')}</TableHead>
                <TableHead>{t('staff.colMfa')}</TableHead>
                <TableHead>{t('staff.colStatus')}</TableHead>
                <TableHead className="text-end">{t('staff.colActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    {t('staff.empty')}
                  </TableCell>
                </TableRow>
              )}
              {data.items.map((member) => (
                <TableRow key={member._id}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell className="text-muted-foreground" dir="ltr">
                    {member.email}
                  </TableCell>
                  <TableCell>{t(`roles.${member.role}`)}</TableCell>
                  <TableCell>
                    <div className="flex max-w-64 flex-wrap gap-1">
                      {member.permissions.length === 0 && <span className="text-muted-foreground">—</span>}
                      {member.permissions.map((area) => (
                        <Badge key={area} variant="outline">
                          {t(`staff.area.${area}`, { defaultValue: humanize(area) })}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {member.mfaEnabled ? t('common.yes') : t('common.no')}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {member.active === false ? t('staff.statusInactive') : t('staff.statusActive')}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button size="sm" variant="outline" onClick={() => openManage(member)}>
                      {t('staff.manage')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <MoneyActionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('staff.createTitle')}
        body={t('staff.createBody')}
        confirmLabel={t('staff.newStaff')}
        busy={creating}
        valid={createValid}
        onConfirm={(pw) => void submitCreate(pw)}
      >
        <div className="space-y-2">
          <Label htmlFor="staff-name">{t('staff.colName')}</Label>
          <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff-email">{t('staff.colEmail')}</Label>
          <Input id="staff-email" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="staff-pass">{t('staff.passwordLabel')}</Label>
            <Input id="staff-pass" dir="ltr" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-pass2">{t('staff.passwordConfirmLabel')}</Label>
            <Input id="staff-pass2" dir="ltr" type="password" autoComplete="new-password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t('staff.passwordHint')}</p>
        <div className="space-y-2">
          <Label>{t('staff.colRole')}</Label>
          <Select value={newRole} onValueChange={(v) => setNewRole(v as StaffRole)}>
            <SelectTrigger aria-label={t('staff.colRole')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lowerRoles.map((r) => (
                <SelectItem key={r} value={r}>
                  {t(`roles.${r}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t('staff.colPermissions')}</Label>
          <div className="grid grid-cols-2 gap-2">
            {grantableAreas.map((area) => (
              <label key={area} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={newAreas.includes(area)}
                  onChange={() => toggleArea(area, newAreas, setNewAreas)}
                />
                <span>{t(`staff.area.${area}`, { defaultValue: humanize(area) })}</span>
              </label>
            ))}
          </div>
        </div>
      </MoneyActionDialog>

      <MoneyActionDialog
        open={managing !== null}
        onOpenChange={(open) => !open && setManaging(null)}
        title={managing?.name ?? ''}
        body={t('staff.manageBody')}
        confirmLabel={t('common.save')}
        busy={busy}
        valid={manageChanged}
        onConfirm={(pw) => void submitManage(pw)}
      >
        <div className="space-y-2">
          <Label>{t('staff.colRole')}</Label>
          <Select value={editRole} onValueChange={(v) => setEditRole(v as StaffRole)}>
            <SelectTrigger aria-label={t('staff.colRole')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lowerRoles.map((r) => (
                <SelectItem key={r} value={r}>
                  {t(`roles.${r}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t('staff.colPermissions')}</Label>
          <div className="grid grid-cols-2 gap-2">
            {grantableAreas.map((area) => (
              <label key={area} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={editAreas.includes(area)}
                  onChange={() => toggleArea(area, editAreas, setEditAreas)}
                />
                <span>{t(`staff.area.${area}`, { defaultValue: humanize(area) })}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-3">
          {managing && managing.active !== false ? (
            <Button size="sm" variant="negative" disabled={busy} onClick={() => setLifecycle('deactivate')}>
              {t('staff.deactivate')}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setLifecycle('reactivate')}>
              {t('staff.reactivate')}
            </Button>
          )}
          {managing?.mfaEnabled && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setLifecycle('resetMfa')}>
              {t('staff.resetMfa')}
            </Button>
          )}
        </div>
      </MoneyActionDialog>

      <MoneyActionDialog
        open={lifecycle !== null}
        onOpenChange={(open) => !open && setLifecycle(null)}
        title={lifecycle ? t(`staff.${lifecycle}Title`) : ''}
        body={lifecycle ? t(`staff.${lifecycle}Body`, { name: managing?.name ?? '' }) : ''}
        confirmLabel={lifecycle ? t(`staff.${lifecycle}`) : ''}
        busy={busy}
        valid
        onConfirm={(pw) => {
          if (lifecycle) void submitLifecycle(pw, lifecycle)
        }}
      >
        <p className="text-sm text-muted-foreground">{managing?.email}</p>
      </MoneyActionDialog>
    </div>
  )
}
