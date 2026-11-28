/**
 * src/features/providers/components/ProviderProfileForm.tsx
 * ------------------------------------------------------------------
 * Editable professional profile for an existing provider application.
 * Account contact, profession, approval, balance, and coordinates remain read-only.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  AlertTriangle,
  CalendarDays,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAccess } from '@/hooks/useAccess'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { queryErrorCode, queryErrorMessage, queryErrorStatus } from '@/lib/queryError'
import { useUpdateProviderMutation } from '../api'
import { useProviderApplication } from '../hooks/useProviders'
import type { ProviderProfile, UpdateProviderProfileRequest } from '../types'

const CURRENT_YEAR = new Date().getFullYear()
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/
const DAY_VALUES = ['0', '1', '2', '3', '4', '5', '6'] as const

const optionalYearSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === '' ||
      (/^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= CURRENT_YEAR),
    `Enter a year between 1900 and ${CURRENT_YEAR}, or leave it empty`,
  )

const credentialSchema = z.object({
  degree: z.string().trim().min(1, 'Degree is required').max(200, 'Use 200 characters or fewer'),
  institution: z.string().trim().max(200, 'Use 200 characters or fewer'),
  year: optionalYearSchema,
})

const certificationSchema = z.object({
  name: z.string().trim().min(1, 'Certification name is required').max(200, 'Use 200 characters or fewer'),
  issuer: z.string().trim().max(200, 'Use 200 characters or fewer'),
  year: optionalYearSchema,
})

const weeklySlotSchema = z
  .object({
    day: z.enum(DAY_VALUES),
    from: z.string().regex(HH_MM, 'Enter a valid 24-hour start time'),
    to: z.string().regex(HH_MM, 'Enter a valid 24-hour end time'),
  })
  .refine((slot) => slot.from < slot.to, {
    path: ['to'],
    message: 'End time must be later than start time',
  })

const providerProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150, 'Use 150 characters or fewer'),
  bio: z.string().trim().max(1000, 'Use 1000 characters or fewer'),
  yearsOfExperience: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole number')
    .refine((value) => Number(value) <= 60, 'Experience must be between 0 and 60 years'),
  education: z.array(credentialSchema).max(20, 'Add up to 20 education entries'),
  certifications: z.array(certificationSchema).max(20, 'Add up to 20 certifications'),
  serviceArea: z.object({
    governorates: z
      .array(z.string().trim().min(1, 'Governorate is required').max(100, 'Use 100 characters or fewer'))
      .max(50, 'Add up to 50 governorates')
      .refine((names) => new Set(names).size === names.length, 'Governorates must be unique'),
    radiusKm: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/, 'Enter a valid radius')
      .refine((value) => Number(value) <= 500, 'Radius must be between 0 and 500 km'),
  }),
  availability: z.object({
    weeklySlots: z
      .array(weeklySlotSchema)
      .max(50, 'Add up to 50 weekly slots')
      .refine((slots) => {
        const sorted = [...slots].sort((a, b) => Number(a.day) - Number(b.day) || a.from.localeCompare(b.from))
        return sorted.every((slot, index) => {
          const previous = sorted[index - 1]
          return !previous || previous.day !== slot.day || previous.to <= slot.from
        })
      }, 'Availability slots on the same day cannot overlap'),
  }),
})

export type ProviderProfileFormValues = z.infer<typeof providerProfileSchema>

function toFormValues(provider: ProviderProfile): ProviderProfileFormValues {
  return {
    fullName: provider.fullName ?? '',
    bio: provider.bio ?? '',
    yearsOfExperience: String(provider.yearsOfExperience ?? 0),
    education: provider.education.map((entry) => ({
      degree: entry.degree,
      institution: entry.institution ?? '',
      year: entry.year == null ? '' : String(entry.year),
    })),
    certifications: provider.certifications.map((entry) => ({
      name: entry.name,
      issuer: entry.issuer ?? '',
      year: entry.year == null ? '' : String(entry.year),
    })),
    serviceArea: {
      governorates: provider.serviceArea.governorates,
      radiusKm: String(provider.serviceArea.radiusKm ?? 0),
    },
    availability: {
      weeklySlots: provider.availability.weeklySlots.map((slot) => ({
        day: String(slot.day) as ProviderProfileFormValues['availability']['weeklySlots'][number]['day'],
        from: slot.from,
        to: slot.to,
      })),
    },
  }
}

function toRequest(
  values: ProviderProfileFormValues,
  updatedAt: string,
  isFieldDirty: (name: FieldPath<ProviderProfileFormValues>) => boolean,
): UpdateProviderProfileRequest {
  const request: UpdateProviderProfileRequest = { updatedAt }
  if (isFieldDirty('fullName')) request.fullName = values.fullName
  if (isFieldDirty('bio')) request.bio = values.bio
  if (isFieldDirty('yearsOfExperience')) request.yearsOfExperience = Number(values.yearsOfExperience)
  if (isFieldDirty('education')) {
    request.education = values.education.map((entry) => ({
      degree: entry.degree,
      institution: entry.institution,
      ...(entry.year ? { year: Number(entry.year) } : {}),
    }))
  }
  if (isFieldDirty('certifications')) {
    request.certifications = values.certifications.map((entry) => ({
      name: entry.name,
      issuer: entry.issuer,
      ...(entry.year ? { year: Number(entry.year) } : {}),
    }))
  }
  if (isFieldDirty('serviceArea')) {
    request.serviceArea = {
      governorates: values.serviceArea.governorates,
      radiusKm: Number(values.serviceArea.radiusKm),
    }
  }
  if (isFieldDirty('availability')) {
    request.availability = {
      weeklySlots: values.availability.weeklySlots.map((slot) => ({
        day: Number(slot.day),
        from: slot.from,
        to: slot.to,
      })),
    }
  }
  return request
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1 text-xs text-destructive">
      {message}
    </p>
  )
}

interface ProviderProfileFormProps {
  applicationId: string
  provider: ProviderProfile
  professionName: string
  email: string | null
  phone: string | null
  onDirtyChange?: (isDirty: boolean) => void
}

export function ProviderProfileForm({
  applicationId,
  provider,
  professionName,
  email,
  phone,
  onDirtyChange,
}: ProviderProfileFormProps) {
  const { hasPermission } = useAccess()
  const canEdit = hasPermission('providers')
  const [updateProvider, { isLoading: isSaving }] = useUpdateProviderMutation()
  const { refetch: refetchApplication } = useProviderApplication(applicationId)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [hasConflict, setHasConflict] = useState(false)
  const [isReloading, setIsReloading] = useState(false)
  const [baselineUpdatedAt, setBaselineUpdatedAt] = useState(provider.updatedAt)
  const isDirtyRef = useRef(false)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    getFieldState,
    formState: { errors, isDirty },
  } = useForm<ProviderProfileFormValues>({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: toFormValues(provider),
  })

  const education = useFieldArray({ control, name: 'education' })
  const certifications = useFieldArray({ control, name: 'certifications' })
  const weeklySlots = useFieldArray({ control, name: 'availability.weeklySlots' })
  const governorateValues = useWatch({ control, name: 'serviceArea.governorates' }) ?? []

  useUnsavedChanges(isDirty)

  useEffect(() => {
    isDirtyRef.current = isDirty
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    if (new Date(provider.updatedAt).getTime() <= new Date(baselineUpdatedAt).getTime()) return
    if (isDirtyRef.current) {
      setHasConflict(true)
      return
    }
    reset(toFormValues(provider))
    setBaselineUpdatedAt(provider.updatedAt)
  }, [baselineUpdatedAt, provider, reset])

  if (!canEdit) {
    return (
      <Alert variant="default" icon={<ShieldCheck className="h-4 w-4" />}>
        <AlertDescription>You do not have permission to edit provider profiles.</AlertDescription>
      </Alert>
    )
  }

  const discardChanges = () => {
    reset(toFormValues(provider))
    setBaselineUpdatedAt(provider.updatedAt)
    setSubmitError(null)
    setHasConflict(false)
  }

  const loadLatestProfile = async () => {
    setIsReloading(true)
    try {
      const result = await refetchApplication().unwrap()
      if (!result.provider) throw new Error('No provider profile was returned')
      reset(toFormValues(result.provider))
      setBaselineUpdatedAt(result.provider.updatedAt)
      setSubmitError(null)
      setHasConflict(false)
      toast.success('Latest provider profile loaded')
    } catch (error) {
      toast.error(queryErrorMessage(error, 'Failed to load the latest provider profile'))
    } finally {
      setIsReloading(false)
    }
  }

  const onSubmit = async (values: ProviderProfileFormValues) => {
    setSubmitError(null)
    try {
      const saved = await updateProvider({
        id: applicationId,
        data: toRequest(values, baselineUpdatedAt, (name) => getFieldState(name).isDirty),
      }).unwrap()
      isDirtyRef.current = false
      reset(toFormValues(saved))
      setBaselineUpdatedAt(saved.updatedAt)
      setHasConflict(false)
      toast.success('Provider profile updated')
    } catch (error) {
      const conflict = queryErrorStatus(error) === 409 || queryErrorCode(error) === 'CHANGED_MEANWHILE'
      if (conflict) setHasConflict(true)
      const message = conflict
        ? 'This profile changed in another session. Your edits are preserved; load the latest version before saving again.'
        : queryErrorMessage(error, 'Failed to update the provider profile')
      setSubmitError(message)
      toast.error(message)
    }
  }

  const busy = isSaving || isReloading

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        void handleSubmit(onSubmit)(event)
      }}
      noValidate
      aria-busy={busy}
    >
      <fieldset disabled={busy} className="space-y-6">
        <legend className="sr-only">Edit provider professional profile</legend>

        {hasConflict && (
          <Alert variant="default" icon={<AlertTriangle className="h-4 w-4" />}>
            <AlertDescription className="space-y-3">
              <p>
                This profile changed after you opened it. Your unsaved edits are still here. Load the latest
                version to discard them and start from the current server data.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={loadLatestProfile} disabled={busy}>
                {isReloading ? (
                  <Loader2 className="me-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="me-1.5 h-4 w-4" />
                )}
                Load latest profile
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {submitError && !hasConflict && (
          <Alert variant="destructive" icon={<AlertTriangle className="h-4 w-4" />}>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle level={3} className="flex items-center gap-2 text-base">
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Account and profession
            </CardTitle>
            <CardDescription>
              Contact details and profession are managed in their existing workflows and are read-only here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-3">
              {[
                ['Email', email ?? 'Not provided'],
                ['Phone', phone ?? 'Not provided'],
                ['Profession', professionName],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-sm">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle level={3} className="text-base">Professional details</CardTitle>
            <CardDescription>Update the provider&apos;s public name, biography, and experience.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="provider-full-name">Full name</Label>
              <Input
                id="provider-full-name"
                autoComplete="name"
                maxLength={150}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'provider-full-name-error' : undefined}
                {...register('fullName')}
              />
              <FieldError id="provider-full-name-error" message={errors.fullName?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="provider-bio">Biography</Label>
              <Textarea
                id="provider-bio"
                rows={4}
                maxLength={1000}
                placeholder="Professional background, specialties, and approach to care"
                aria-invalid={Boolean(errors.bio)}
                aria-describedby={errors.bio ? 'provider-bio-error' : undefined}
                {...register('bio')}
              />
              <FieldError id="provider-bio-error" message={errors.bio?.message} />
            </div>

            <div className="space-y-2 sm:max-w-xs">
              <Label htmlFor="provider-experience">Years of experience</Label>
              <Input
                id="provider-experience"
                type="number"
                min={0}
                max={60}
                step={1}
                inputMode="numeric"
                aria-invalid={Boolean(errors.yearsOfExperience)}
                aria-describedby={errors.yearsOfExperience ? 'provider-experience-error' : undefined}
                {...register('yearsOfExperience')}
              />
              <FieldError id="provider-experience-error" message={errors.yearsOfExperience?.message} />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle level={3} className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Education
              </CardTitle>
              <CardDescription>Add up to 20 degrees or educational qualifications.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {education.fields.length === 0 && (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No education entries have been added.
                </p>
              )}
              {education.fields.map((field, index) => (
                <div key={field.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">Education {index + 1}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-10 text-destructive"
                      aria-label={`Remove education ${index + 1}`}
                      onClick={() => education.remove(index)}
                    >
                      <Trash2 className="me-1.5 h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`education-${index}-degree`}>Degree</Label>
                    <Input
                      id={`education-${index}-degree`}
                      maxLength={200}
                      aria-invalid={Boolean(errors.education?.[index]?.degree)}
                      aria-describedby={errors.education?.[index]?.degree ? `education-${index}-degree-error` : undefined}
                      {...register(`education.${index}.degree`)}
                    />
                    <FieldError
                      id={`education-${index}-degree-error`}
                      message={errors.education?.[index]?.degree?.message}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
                    <div className="space-y-2">
                      <Label htmlFor={`education-${index}-institution`}>Institution</Label>
                      <Input
                        id={`education-${index}-institution`}
                        maxLength={200}
                        aria-invalid={Boolean(errors.education?.[index]?.institution)}
                        aria-describedby={errors.education?.[index]?.institution ? `education-${index}-institution-error` : undefined}
                        {...register(`education.${index}.institution`)}
                      />
                      <FieldError
                        id={`education-${index}-institution-error`}
                        message={errors.education?.[index]?.institution?.message}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`education-${index}-year`}>Year</Label>
                      <Input
                        id={`education-${index}-year`}
                        type="number"
                        min={1900}
                        max={CURRENT_YEAR}
                        step={1}
                        inputMode="numeric"
                        placeholder="Optional"
                        aria-invalid={Boolean(errors.education?.[index]?.year)}
                        aria-describedby={errors.education?.[index]?.year ? `education-${index}-year-error` : undefined}
                        {...register(`education.${index}.year`)}
                      />
                      <FieldError
                        id={`education-${index}-year-error`}
                        message={errors.education?.[index]?.year?.message}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="min-h-10"
                disabled={education.fields.length >= 20}
                onClick={() => education.append({ degree: '', institution: '', year: '' })}
              >
                <Plus className="me-1.5 h-4 w-4" />
                Add education
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle level={3} className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Certifications
              </CardTitle>
              <CardDescription>Add up to 20 professional certifications.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {certifications.fields.length === 0 && (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No certifications have been added.
                </p>
              )}
              {certifications.fields.map((field, index) => (
                <div key={field.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">Certification {index + 1}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-10 text-destructive"
                      aria-label={`Remove certification ${index + 1}`}
                      onClick={() => certifications.remove(index)}
                    >
                      <Trash2 className="me-1.5 h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`certification-${index}-name`}>Certification name</Label>
                    <Input
                      id={`certification-${index}-name`}
                      maxLength={200}
                      aria-invalid={Boolean(errors.certifications?.[index]?.name)}
                      aria-describedby={errors.certifications?.[index]?.name ? `certification-${index}-name-error` : undefined}
                      {...register(`certifications.${index}.name`)}
                    />
                    <FieldError
                      id={`certification-${index}-name-error`}
                      message={errors.certifications?.[index]?.name?.message}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
                    <div className="space-y-2">
                      <Label htmlFor={`certification-${index}-issuer`}>Issuing organization</Label>
                      <Input
                        id={`certification-${index}-issuer`}
                        maxLength={200}
                        aria-invalid={Boolean(errors.certifications?.[index]?.issuer)}
                        aria-describedby={errors.certifications?.[index]?.issuer ? `certification-${index}-issuer-error` : undefined}
                        {...register(`certifications.${index}.issuer`)}
                      />
                      <FieldError
                        id={`certification-${index}-issuer-error`}
                        message={errors.certifications?.[index]?.issuer?.message}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`certification-${index}-year`}>Year</Label>
                      <Input
                        id={`certification-${index}-year`}
                        type="number"
                        min={1900}
                        max={CURRENT_YEAR}
                        step={1}
                        inputMode="numeric"
                        placeholder="Optional"
                        aria-invalid={Boolean(errors.certifications?.[index]?.year)}
                        aria-describedby={errors.certifications?.[index]?.year ? `certification-${index}-year-error` : undefined}
                        {...register(`certifications.${index}.year`)}
                      />
                      <FieldError
                        id={`certification-${index}-year-error`}
                        message={errors.certifications?.[index]?.year?.message}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="min-h-10"
                disabled={certifications.fields.length >= 20}
                onClick={() => certifications.append({ name: '', issuer: '', year: '' })}
              >
                <Plus className="me-1.5 h-4 w-4" />
                Add certification
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle level={3} className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Service area
              </CardTitle>
              <CardDescription>Set the governorates served and maximum travel radius.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Label>Governorates</Label>
                  <span className="text-xs text-muted-foreground">{governorateValues.length}/50</span>
                </div>
                {governorateValues.length === 0 && (
                  <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                    No service governorates have been added.
                  </p>
                )}
                {governorateValues.map((_value, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <div className="min-w-0 flex-1 space-y-2">
                      <Label htmlFor={`governorate-${index}`} className="sr-only">
                        Governorate {index + 1}
                      </Label>
                      <Input
                        id={`governorate-${index}`}
                        maxLength={100}
                        aria-invalid={Boolean(errors.serviceArea?.governorates?.[index])}
                        aria-describedby={errors.serviceArea?.governorates?.[index] ? `governorate-${index}-error` : undefined}
                        {...register(`serviceArea.governorates.${index}`)}
                      />
                      <FieldError
                        id={`governorate-${index}-error`}
                        message={errors.serviceArea?.governorates?.[index]?.message}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="min-h-10 min-w-10 text-destructive"
                      aria-label={`Remove governorate ${index + 1}`}
                      onClick={() =>
                        setValue(
                          'serviceArea.governorates',
                          governorateValues.filter((_, valueIndex) => valueIndex !== index),
                          { shouldDirty: true, shouldValidate: true },
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <FieldError message={errors.serviceArea?.governorates?.root?.message} />
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10"
                  disabled={governorateValues.length >= 50}
                  onClick={() =>
                    setValue('serviceArea.governorates', [...governorateValues, ''], {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  <Plus className="me-1.5 h-4 w-4" />
                  Add governorate
                </Button>
              </div>

              <div className="space-y-2 sm:max-w-xs">
                <Label htmlFor="provider-radius">Travel radius (km)</Label>
                <Input
                  id="provider-radius"
                  type="number"
                  min={0}
                  max={500}
                  step="any"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.serviceArea?.radiusKm)}
                  aria-describedby={errors.serviceArea?.radiusKm ? 'provider-radius-error' : undefined}
                  {...register('serviceArea.radiusKm')}
                />
                <FieldError id="provider-radius-error" message={errors.serviceArea?.radiusKm?.message} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle level={3} className="flex items-center gap-2 text-base">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Weekly availability
              </CardTitle>
              <CardDescription>Add non-overlapping time ranges using the model&apos;s day values 0 through 6.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {weeklySlots.fields.length === 0 && (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No weekly availability slots have been added.
                </p>
              )}
              {weeklySlots.fields.map((field, index) => (
                <div key={field.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">Availability slot {index + 1}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-10 text-destructive"
                      aria-label={`Remove availability slot ${index + 1}`}
                      onClick={() => weeklySlots.remove(index)}
                    >
                      <Trash2 className="me-1.5 h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor={`availability-${index}-day`}>Day</Label>
                      <Controller
                        name={`availability.weeklySlots.${index}.day`}
                        control={control}
                        render={({ field: controllerField }) => (
                          <Select
                            value={controllerField.value}
                            onValueChange={controllerField.onChange}
                          >
                            <SelectTrigger
                              id={`availability-${index}-day`}
                              ref={controllerField.ref}
                              onBlur={controllerField.onBlur}
                              aria-label={`Day for availability slot ${index + 1}`}
                              aria-invalid={Boolean(errors.availability?.weeklySlots?.[index]?.day)}
                              aria-describedby={errors.availability?.weeklySlots?.[index]?.day ? `availability-${index}-day-error` : undefined}
                            >
                              <SelectValue placeholder="Select day" />
                            </SelectTrigger>
                            <SelectContent>
                              {DAY_VALUES.map((day) => (
                                <SelectItem key={day} value={day}>Day {day}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <FieldError
                        id={`availability-${index}-day-error`}
                        message={errors.availability?.weeklySlots?.[index]?.day?.message}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`availability-${index}-from`}>From</Label>
                      <Input
                        id={`availability-${index}-from`}
                        type="time"
                        step={60}
                        aria-invalid={Boolean(errors.availability?.weeklySlots?.[index]?.from)}
                        aria-describedby={errors.availability?.weeklySlots?.[index]?.from ? `availability-${index}-from-error` : undefined}
                        {...register(`availability.weeklySlots.${index}.from`)}
                      />
                      <FieldError
                        id={`availability-${index}-from-error`}
                        message={errors.availability?.weeklySlots?.[index]?.from?.message}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`availability-${index}-to`}>To</Label>
                      <Input
                        id={`availability-${index}-to`}
                        type="time"
                        step={60}
                        aria-invalid={Boolean(errors.availability?.weeklySlots?.[index]?.to)}
                        aria-describedby={errors.availability?.weeklySlots?.[index]?.to ? `availability-${index}-to-error` : undefined}
                        {...register(`availability.weeklySlots.${index}.to`)}
                      />
                      <FieldError
                        id={`availability-${index}-to-error`}
                        message={errors.availability?.weeklySlots?.[index]?.to?.message}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <FieldError message={errors.availability?.weeklySlots?.root?.message} />
              <Button
                type="button"
                variant="outline"
                className="min-h-10"
                disabled={weeklySlots.fields.length >= 50}
                onClick={() => weeklySlots.append({ day: '0', from: '09:00', to: '17:00' })}
              >
                <Plus className="me-1.5 h-4 w-4" />
                Add availability slot
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {isDirty ? 'You have unsaved changes.' : 'All profile changes are saved.'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={discardChanges} disabled={!isDirty || busy}>
              Discard changes
            </Button>
            <Button type="submit" disabled={!isDirty || busy}>
              {isSaving ? (
                <Loader2 className="me-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Save className="me-1.5 h-4 w-4" />
              )}
              {isSaving ? 'Saving…' : 'Save profile'}
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  )
}
