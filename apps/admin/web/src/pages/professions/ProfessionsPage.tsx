/**
 * src/pages/professions/ProfessionsPage.tsx
 * ------------------------------------------------------------------
 * GET /professions — reference data. Any staff reads; owner/super-admin
 * create and edit (no password: the backend does not re-ask here). The code
 * is permanent. requiredDocumentTypes must include national_id (1 to 9
 * different types). Deactivating only hides the profession from new sign-ups;
 * changed document types only affect applications not decided yet.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { FilterTabs, LoadErrorCard } from '@/components/data/list-helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Profession } from '@/features/providers/providersApi'
import {
  useCreateProfessionMutation,
  useGetProfessionsManageQuery,
  useUpdateProfessionMutation,
} from '@/features/professions/professionsApi'
import { useAccess } from '@/hooks/useAccess'
import { apiErrorMessage } from '@/lib/apiError'

const DOC_TYPES = [
  'national_id',
  'degree',
  'internship',
  'license',
  'syndicate_card',
  'bls',
  'experience',
  'certificate',
  'other',
] as const

const TABS = [
  { value: 'all', labelKey: 'professions.filterAll' },
  { value: 'true', labelKey: 'professions.filterActive' },
  { value: 'false', labelKey: 'professions.filterInactive' },
]

export function ProfessionsPage() {
  const { t } = useTranslation()
  const { hasRole } = useAccess()
  const canEdit = hasRole(['owner', 'super-admin'])

  const [active, setActive] = useState<'all' | 'true' | 'false'>('all')
  const { data, isLoading, isError, refetch } = useGetProfessionsManageQuery({ active })
  const [create, { isLoading: creating }] = useCreateProfessionMutation()
  const [update, { isLoading: updating }] = useUpdateProfessionMutation()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Profession | null>(null)
  const [code, setCode] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [docs, setDocs] = useState<string[]>(['national_id'])

  const openCreate = () => {
    setEditing(null)
    setCode('')
    setNameAr('')
    setNameEn('')
    setDocs(['national_id'])
    setOpen(true)
  }
  const openEdit = (profession: Profession) => {
    setEditing(profession)
    setCode(profession.code)
    setNameAr(profession.nameAr)
    setNameEn(profession.nameEn)
    setDocs(profession.requiredDocumentTypes)
    setOpen(true)
  }

  const nameOk = (value: string) => value.trim().length >= 2 && value.trim().length <= 60
  const valid =
    (editing !== null || /^[a-z0-9_]{3,30}$/.test(code)) &&
    nameOk(nameAr) &&
    nameOk(nameEn) &&
    docs.includes('national_id') &&
    docs.length >= 1 &&
    docs.length <= 9

  const submit = async () => {
    try {
      if (editing) {
        await update({
          id: editing._id,
          changes: {
            nameAr: nameAr.trim(),
            nameEn: nameEn.trim(),
            requiredDocumentTypes: docs,
          },
        }).unwrap()
        notify.success(t('professions.updated'))
      } else {
        await create({
          code,
          nameAr: nameAr.trim(),
          nameEn: nameEn.trim(),
          requiredDocumentTypes: docs,
        }).unwrap()
        notify.success(t('professions.created'))
      }
      setOpen(false)
    } catch (error) {
      notify.error(apiErrorMessage(error, t('professions.actionError')))
    }
  }

  const toggleActive = async (profession: Profession) => {
    try {
      await update({ id: profession._id, changes: { isActive: !profession.isActive } }).unwrap()
      notify.success(profession.isActive ? t('professions.deactivated') : t('professions.activated'))
    } catch (error) {
      notify.error(apiErrorMessage(error, t('professions.actionError')))
    }
  }

  const toggleDoc = (type: string) => {
    if (type === 'national_id') return
    setDocs(docs.includes(type) ? docs.filter((d) => d !== type) : [...docs, type])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('professions.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('professions.description')}</p>
        </div>
        {canEdit && <Button onClick={openCreate}>{t('professions.newProfession')}</Button>}
      </div>

      <FilterTabs
        tabs={TABS}
        value={active}
        onChange={(value) => setActive(value as 'all' | 'true' | 'false')}
        label={t('professions.filterLabel')}
      />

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
                <TableHead>{t('professions.colCode')}</TableHead>
                <TableHead>{t('professions.colNameEn')}</TableHead>
                <TableHead>{t('professions.colNameAr')}</TableHead>
                <TableHead>{t('professions.colDocs')}</TableHead>
                <TableHead>{t('professions.colStatus')}</TableHead>
                {canEdit && <TableHead className="text-end">{t('professions.colActions')}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {t('professions.empty')}
                  </TableCell>
                </TableRow>
              )}
              {data.map((profession) => (
                <TableRow key={profession._id}>
                  <TableCell className="font-mono text-xs" dir="ltr">
                    {profession.code}
                  </TableCell>
                  <TableCell className="font-medium">{profession.nameEn}</TableCell>
                  <TableCell>{profession.nameAr}</TableCell>
                  <TableCell>
                    <div className="flex max-w-72 flex-wrap gap-1">
                      {profession.requiredDocumentTypes.map((type) => (
                        <Badge key={type} variant="outline">
                          {t(`docType.${type}`)}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {profession.isActive ? t('professions.filterActive') : t('professions.filterInactive')}
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-end">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(profession)}>
                          {t('professions.edit')}
                        </Button>
                        <Button size="sm" variant="secondary" disabled={updating} onClick={() => void toggleActive(profession)}>
                          {profession.isActive ? t('professions.deactivate') : t('professions.activate')}
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t('professions.editTitle') : t('professions.createTitle')}</DialogTitle>
            <DialogDescription>{t('professions.formBody')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="prof-code">{t('professions.colCode')}</Label>
              <Input
                id="prof-code"
                dir="ltr"
                value={code}
                disabled={editing !== null}
                onChange={(event) => setCode(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t('professions.codeHint')}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="prof-en">{t('professions.colNameEn')}</Label>
                <Input id="prof-en" dir="ltr" value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-ar">{t('professions.colNameAr')}</Label>
                <Input id="prof-ar" value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t('professions.colDocs')}</Label>
              <div className="grid grid-cols-2 gap-2">
                {DOC_TYPES.map((type) => (
                  <label key={type} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={docs.includes(type)}
                      disabled={type === 'national_id'}
                      onChange={() => toggleDoc(type)}
                    />
                    <span>{t(`docType.${type}`)}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t('professions.docsHint')}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="positive" onClick={() => void submit()} disabled={!valid || creating || updating}>
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
