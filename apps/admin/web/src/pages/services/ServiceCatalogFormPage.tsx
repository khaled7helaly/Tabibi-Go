/**
 * src/pages/services/ServiceCatalogFormPage.tsx
 * ------------------------------------------------------------------
 * Create (/service-catalog/new) and edit (/service-catalog/:id/edit) a catalog
 * service. Owner/super-admin only (the server enforces it). The form mirrors
 * validators/catalogValidator.js field for field:
 *   code (create only)   3-40: lowercase letters, digits, - or _
 *   nameAr / nameEn      3-100 characters
 *   descriptions         up to 1000, optional
 *   professionIds        1 to 5 active professions
 *   practicalChecklist   one per line; 1-15 items of 3-200 chars when the exam
 *                        is required, up to 15 otherwise
 *   requirements         one per line; up to 10 of 1-200 chars
 *   durationOptions      comma separated; 1-6 whole minutes 15-480, multiples of 5
 *   priceReference       both or neither, EGP, 0 < min <= max <= 100000 (2 decimals)
 *   eligibility          minRating/maxRating 0-5 (1 decimal), min below max
 * On edit an emptied price reference or eligibility is sent as null, which
 * REMOVES it (serviceCatalogService.update). The server re-checks everything
 * (including the final combination) and its message is toasted on 400/409.
 */

import { useState } from 'react'
import { useParams } from 'react-router'
import { useVtNavigate } from '@/lib/useVtNavigate'
import { useTranslation } from 'react-i18next'
import { notify } from '@/lib/notify'

import { LoadErrorCard } from '@/components/data/list-helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useGetProfessionsQuery } from '@/features/providers/providersApi'
import {
  useCreateCatalogItemMutation,
  useGetCatalogItemQuery,
  useUpdateCatalogItemMutation,
  type CatalogPayload,
} from '@/features/services/servicesApi'
import { apiErrorMessage } from '@/lib/apiError'

const CODE_RE = /^[a-z0-9][a-z0-9_-]{2,39}$/

function parseLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function parseDurations(value: string): number[] | null {
  const parts = value
    .split(/[,\s]+/)
    .map((part) => part.trim())
    .filter(Boolean)
  const numbers = parts.map((part) => Number(part))
  if (
    numbers.length < 1 ||
    numbers.length > 6 ||
    new Set(numbers).size !== numbers.length ||
    numbers.some((n) => !Number.isInteger(n) || n < 15 || n > 480 || n % 5 !== 0)
  ) {
    return null
  }
  return numbers
}

function parseMoney(value: string): number | null {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  if (Math.abs(Math.round(n * 100) - n * 100) >= 1e-9) return null
  return n
}

function parseRating(value: string): number | null {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0 || n > 5) return null
  if (Math.abs(Math.round(n * 10) - n * 10) >= 1e-9) return null
  return n
}

export function ServiceCatalogFormPage() {
  const { t } = useTranslation()
  const navigate = useVtNavigate()
  const { id } = useParams()
  const editing = Boolean(id)

  const { data: professions } = useGetProfessionsQuery()
  const { data: existing, isLoading: loadingItem, isError } = useGetCatalogItemQuery(id ?? '', { skip: !editing })
  const [createItem, { isLoading: creating }] = useCreateCatalogItemMutation()
  const [updateItem, { isLoading: updating }] = useUpdateCatalogItemMutation()
  const busy = creating || updating

  const [code, setCode] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [descriptionAr, setDescriptionAr] = useState('')
  const [descriptionEn, setDescriptionEn] = useState('')
  const [professionIds, setProfessionIds] = useState<string[]>([])
  const [requiresExam, setRequiresExam] = useState(true)
  const [checklist, setChecklist] = useState('')
  const [requirements, setRequirements] = useState('')
  const [durations, setDurations] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [minRating, setMinRating] = useState('')
  const [maxRating, setMaxRating] = useState('')

  // Fill the form once the item arrives (adjust-state-during-render, not an effect)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  if (editing && existing && loadedFor !== existing._id) {
    setLoadedFor(existing._id)
    setCode(existing.code)
    setNameAr(existing.nameAr)
    setNameEn(existing.nameEn)
    setDescriptionAr(existing.descriptionAr ?? '')
    setDescriptionEn(existing.descriptionEn ?? '')
    setProfessionIds(existing.professionIds.map(String))
    setRequiresExam(existing.requiresPracticalExam)
    setChecklist((existing.practicalChecklist ?? []).join('\n'))
    setRequirements((existing.requirements ?? []).join('\n'))
    setDurations((existing.durationOptions ?? []).join(', '))
    setPriceMin(existing.priceReference ? String(existing.priceReference.min) : '')
    setPriceMax(existing.priceReference ? String(existing.priceReference.max) : '')
    setMinRating(existing.eligibility?.minRating !== undefined ? String(existing.eligibility.minRating) : '')
    setMaxRating(existing.eligibility?.maxRating !== undefined ? String(existing.eligibility.maxRating) : '')
  }

  // ---- validation (mirrors catalogValidator.js) ----
  const codeOk = editing || CODE_RE.test(code)
  const nameArOk = nameAr.trim().length >= 3 && nameAr.trim().length <= 100
  const nameEnOk = nameEn.trim().length >= 3 && nameEn.trim().length <= 100
  const professionsOk = professionIds.length >= 1 && professionIds.length <= 5
  const checklistItems = parseLines(checklist)
  const checklistOk =
    checklistItems.length <= 15 &&
    (!requiresExam ? true : checklistItems.length >= 1) &&
    checklistItems.every((line) => line.length >= 3 && line.length <= 200)
  const requirementItems = parseLines(requirements)
  const requirementsOk = requirementItems.length <= 10 && requirementItems.every((line) => line.length >= 1 && line.length <= 200)
  const durationValues = parseDurations(durations)
  const durationsOk = durationValues !== null
  const minValue = priceMin.trim() === '' ? null : parseMoney(priceMin)
  const maxValue = priceMax.trim() === '' ? null : parseMoney(priceMax)
  const priceEmpty = priceMin.trim() === '' && priceMax.trim() === ''
  const priceOk =
    priceEmpty ||
    (minValue !== null && maxValue !== null && minValue > 0 && minValue <= maxValue && maxValue <= 100000)
  const minRatingValue = minRating.trim() === '' ? undefined : parseRating(minRating)
  const maxRatingValue = maxRating.trim() === '' ? undefined : parseRating(maxRating)
  const eligibilityEmpty = minRating.trim() === '' && maxRating.trim() === ''
  const eligibilityOk =
    eligibilityEmpty ||
    ((minRatingValue !== undefined || maxRatingValue !== undefined) &&
      (minRatingValue === undefined || minRatingValue !== null) &&
      (maxRatingValue === undefined || maxRatingValue !== null) &&
      (minRatingValue === undefined ||
        maxRatingValue === undefined ||
        maxRatingValue === null ||
        minRatingValue === null ||
        minRatingValue < maxRatingValue))

  const valid =
    codeOk && nameArOk && nameEnOk && professionsOk && checklistOk && requirementsOk && durationsOk && priceOk && eligibilityOk

  const toggleProfession = (professionId: string) => {
    setProfessionIds((current) =>
      current.includes(professionId) ? current.filter((entry) => entry !== professionId) : [...current, professionId],
    )
  }

  const buildPayload = (): CatalogPayload => {
    const payload: CatalogPayload = {
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim(),
      professionIds,
      requiresPracticalExam: requiresExam,
      practicalChecklist: checklistItems,
      requirements: requirementItems,
      durationOptions: durationValues ?? [],
      priceReference: priceEmpty ? (editing ? null : undefined) : { min: minValue ?? 0, max: maxValue ?? 0 },
      eligibility: eligibilityEmpty
        ? editing
          ? null
          : undefined
        : { ...(minRatingValue !== undefined && minRatingValue !== null ? { minRating: minRatingValue } : {}),
            ...(maxRatingValue !== undefined && maxRatingValue !== null ? { maxRating: maxRatingValue } : {}) },
    }
    if (!editing) payload.code = code.trim()
    if (editing || descriptionAr.trim()) payload.descriptionAr = descriptionAr.trim()
    if (editing || descriptionEn.trim()) payload.descriptionEn = descriptionEn.trim()
    return payload
  }

  const submit = async () => {
    if (!valid) return
    try {
      if (editing && id) {
        await updateItem({ id, payload: buildPayload() }).unwrap()
        notify.success(t('catalog.updated'))
        void navigate(`/service-catalog/${id}`)
      } else {
        const created = await createItem(buildPayload()).unwrap()
        notify.success(t('catalog.created'))
        void navigate(`/service-catalog/${created._id}`)
      }
    } catch (error) {
      notify.error(apiErrorMessage(error, t('catalog.actionError')))
    }
  }

  if (editing && isError) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">{t('catalog.editTitle')}</h1>
        <LoadErrorCard onRetry={() => void navigate(`/service-catalog/${id}`)} />
      </div>
    )
  }

  if (editing && (loadingItem || !existing)) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <Card>
          <CardContent className="p-6">
            <div className="h-64 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{editing ? t('catalog.editTitle') : t('catalog.createTitle')}</h1>
        <Button variant="outline" onClick={() => void navigate(editing ? `/service-catalog/${id}` : '/service-catalog')}>
          {t('catalog.backToCatalog')}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('catalog.namesTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!editing && (
              <div className="space-y-2">
                <Label htmlFor="catalog-code">{t('catalog.fieldCode')}</Label>
                <Input id="catalog-code" value={code} onChange={(event) => setCode(event.target.value)} dir="ltr" maxLength={40} />
                <p className="text-xs text-muted-foreground">{t('catalog.codeHint')}</p>
                {code && !codeOk && <p className="text-xs text-destructive">{t('catalog.codeError')}</p>}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="catalog-name-ar">{t('catalog.fieldNameAr')}</Label>
              <Input id="catalog-name-ar" value={nameAr} onChange={(event) => setNameAr(event.target.value)} dir="rtl" maxLength={100} />
              {nameAr && !nameArOk && <p className="text-xs text-destructive">{t('catalog.nameError')}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-name-en">{t('catalog.fieldNameEn')}</Label>
              <Input id="catalog-name-en" value={nameEn} onChange={(event) => setNameEn(event.target.value)} dir="ltr" maxLength={100} />
              {nameEn && !nameEnOk && <p className="text-xs text-destructive">{t('catalog.nameError')}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-desc-ar">{t('catalog.fieldDescriptionAr')}</Label>
              <Textarea
                id="catalog-desc-ar"
                value={descriptionAr}
                onChange={(event) => setDescriptionAr(event.target.value)}
                rows={3}
                dir="rtl"
                maxLength={1000}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-desc-en">{t('catalog.fieldDescriptionEn')}</Label>
              <Textarea
                id="catalog-desc-en"
                value={descriptionEn}
                onChange={(event) => setDescriptionEn(event.target.value)}
                rows={3}
                dir="ltr"
                maxLength={1000}
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">{t('catalog.professionsField')}</p>
              <div className="space-y-2">
                {(professions ?? []).map((profession) => (
                  <label key={profession._id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={professionIds.includes(profession._id)}
                      onChange={() => toggleProfession(profession._id)}
                    />
                    <span>
                      {profession.nameAr} · {profession.nameEn}
                    </span>
                  </label>
                ))}
              </div>
              {!professionsOk && <p className="text-xs text-destructive">{t('catalog.professionsError')}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('catalog.examTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={requiresExam}
                onChange={(event) => setRequiresExam(event.target.checked)}
              />
              <span>{t('catalog.requiresExam')}</span>
            </label>
            <div className="space-y-2">
              <Label htmlFor="catalog-checklist">{t('catalog.checklistLabel')}</Label>
              <Textarea
                id="catalog-checklist"
                value={checklist}
                onChange={(event) => setChecklist(event.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">{t('catalog.checklistHint', { count: checklistItems.length })}</p>
              {!checklistOk && <p className="text-xs text-destructive">{t('catalog.checklistError')}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-requirements">{t('catalog.requirementsLabel')}</Label>
              <Textarea
                id="catalog-requirements"
                value={requirements}
                onChange={(event) => setRequirements(event.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">{t('catalog.requirementsHint')}</p>
              {!requirementsOk && <p className="text-xs text-destructive">{t('catalog.requirementsError')}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-durations">{t('catalog.durationsLabel')}</Label>
              <Input id="catalog-durations" value={durations} onChange={(event) => setDurations(event.target.value)} dir="ltr" />
              <p className="text-xs text-muted-foreground">{t('catalog.durationsHint')}</p>
              {!durationsOk && <p className="text-xs text-destructive">{t('catalog.durationsError')}</p>}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">{t('catalog.priceTitle')}</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="catalog-price-min">{t('catalog.priceMin')}</Label>
                  <Input id="catalog-price-min" value={priceMin} onChange={(event) => setPriceMin(event.target.value)} dir="ltr" inputMode="decimal" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="catalog-price-max">{t('catalog.priceMax')}</Label>
                  <Input id="catalog-price-max" value={priceMax} onChange={(event) => setPriceMax(event.target.value)} dir="ltr" inputMode="decimal" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t('catalog.priceHint')}</p>
              {!priceOk && <p className="text-xs text-destructive">{t('catalog.priceError')}</p>}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">{t('catalog.eligibilityTitle')}</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="catalog-min-rating">{t('catalog.minRating')}</Label>
                  <Input id="catalog-min-rating" value={minRating} onChange={(event) => setMinRating(event.target.value)} dir="ltr" inputMode="decimal" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="catalog-max-rating">{t('catalog.maxRating')}</Label>
                  <Input id="catalog-max-rating" value={maxRating} onChange={(event) => setMaxRating(event.target.value)} dir="ltr" inputMode="decimal" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t('catalog.eligibilityHint')}</p>
              {!eligibilityOk && <p className="text-xs text-destructive">{t('catalog.eligibilityError')}</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex items-center justify-end gap-3 p-4">
          <Button variant="outline" disabled={busy} onClick={() => void navigate(editing ? `/service-catalog/${id}` : '/service-catalog')}>
            {t('common.cancel')}
          </Button>
          <Button variant="positive" disabled={busy || !valid} onClick={() => void submit()}>
            {editing ? t('catalog.saveChanges') : t('catalog.createAction')}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
