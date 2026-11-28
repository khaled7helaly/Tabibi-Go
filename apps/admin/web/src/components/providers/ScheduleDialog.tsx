/**
 * src/components/providers/ScheduleDialog.tsx
 * ------------------------------------------------------------------
 * The schedule form shared by interviews and practical exams, for scheduling a
 * new one and rescheduling an existing one. Mirrors the server rules
 * (validators/assessmentValidator.js): online needs an https meeting link,
 * offline needs a 3-300 character location, the time must be in the future and
 * within 180 days, description up to 1000 characters.
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { AssessmentType } from '@/features/providers/providersApi'

export interface ScheduleFormValues {
  type: AssessmentType
  scheduledAt: string // ISO with timezone
  description?: string
  meetingUrl?: string
  location?: string
}

// datetime-local wants local "YYYY-MM-DDTHH:mm"; the API wants a parseable date (ISO out)
function toLocalInput(iso: string | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function ScheduleDialog({
  open,
  onOpenChange,
  title,
  body,
  busy = false,
  initial,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  body: string
  busy?: boolean
  initial?: { type: AssessmentType; scheduledAt?: string; description?: string; meetingUrl?: string; location?: string }
  onSubmit: (values: ScheduleFormValues) => void
}) {
  const { t } = useTranslation()
  const [type, setType] = useState<AssessmentType>('online')
  const [when, setWhen] = useState('')
  const [meetingUrl, setMeetingUrl] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [timeError, setTimeError] = useState(false)

  // Reset the form as the dialog opens (adjust-state-during-render, not an effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setType(initial?.type ?? 'online')
      setWhen(toLocalInput(initial?.scheduledAt))
      setMeetingUrl(initial?.meetingUrl ?? '')
      setLocation(initial?.location ?? '')
      setDescription(initial?.description ?? '')
      setTimeError(false)
    }
  }

  const whenDate = when ? new Date(when) : null
  const whenParses = whenDate !== null && !Number.isNaN(whenDate.getTime())
  const urlValid = type !== 'online' || /^https:\/\/.+/.test(meetingUrl.trim())
  const locationValid = type !== 'offline' || (location.trim().length >= 3 && location.trim().length <= 300)
  const valid = whenParses && urlValid && locationValid

  const submit = () => {
    if (!valid || !whenDate) return
    // The future-time rule is checked here, not during render (it is time-dependent)
    if (whenDate.getTime() <= Date.now()) {
      setTimeError(true)
      return
    }
    onSubmit({
      type,
      scheduledAt: whenDate.toISOString(),
      description: description.trim() || undefined,
      meetingUrl: type === 'online' ? meetingUrl.trim() : undefined,
      location: type === 'offline' ? location.trim() : undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="schedule-type">{t('applications.typeLabel')}</Label>
            <Select value={type} onValueChange={(value) => setType(value as AssessmentType)}>
              <SelectTrigger id="schedule-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="online">{t('applications.online')}</SelectItem>
                <SelectItem value="offline">{t('applications.offline')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="schedule-when">{t('applications.dateTimeLabel')}</Label>
            <Input id="schedule-when" type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} dir="ltr" />
            {(timeError || (when && !whenParses)) && (
              <p className="text-xs text-destructive">{t('applications.futureTimeError')}</p>
            )}
          </div>
          {type === 'online' ? (
            <div className="space-y-2">
              <Label htmlFor="schedule-url">{t('applications.meetingUrlLabel')}</Label>
              <Input
                id="schedule-url"
                type="url"
                value={meetingUrl}
                onChange={(event) => setMeetingUrl(event.target.value)}
                placeholder="https://..."
                dir="ltr"
              />
              {meetingUrl && !urlValid && <p className="text-xs text-destructive">{t('applications.httpsError')}</p>}
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="schedule-location">{t('applications.locationLabel')}</Label>
              <Input id="schedule-location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={300} />
              {location && !locationValid && <p className="text-xs text-destructive">{t('applications.locationError')}</p>}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="schedule-description">{t('applications.descriptionLabel')}</Label>
            <Textarea
              id="schedule-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={1000}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button disabled={busy || !valid} onClick={submit}>
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
