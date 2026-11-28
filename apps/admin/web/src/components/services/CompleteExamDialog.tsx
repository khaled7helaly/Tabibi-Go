/**
 * src/components/services/CompleteExamDialog.tsx
 * ------------------------------------------------------------------
 * Marking the practical exam of a service as completed. The examiner marks
 * every checklist line passed or failed; the server computes the result
 * (all passed -> passed, anything else -> failed) and a FAILED exam rejects
 * the whole service request in the same transaction (serviceAccessService.
 * completeExam) — the dialog says so before the button is pressed.
 * The body is { checklist: [true|false, ...], notes? }, exactly one boolean
 * per checklist item, in order; notes are staff-only (never sent to the provider).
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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { ServiceExamItem } from '@/features/services/servicesApi'
import { cn } from '@/lib/utils'

export function CompleteExamDialog({
  open,
  onOpenChange,
  exam,
  busy = false,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  exam: ServiceExamItem | null
  busy?: boolean
  onSubmit: (checklist: boolean[], notes?: string) => void
}) {
  const { t } = useTranslation()
  const [results, setResults] = useState<(boolean | null)[]>([])
  const [notes, setNotes] = useState('')

  // Reset the marks as the dialog opens (adjust-state-during-render, not an effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setResults((exam?.checklist ?? []).map(() => null))
      setNotes('')
    }
  }

  const items = exam?.checklist ?? []
  const complete = results.length === items.length && results.every((value) => value !== null)

  const mark = (index: number, value: boolean) => {
    setResults((current) => current.map((entry, i) => (i === index ? value : entry)))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('serviceAccess.completeTitle')}</DialogTitle>
          <DialogDescription>{t('serviceAccess.completeBody')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <p className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-400">
            {t('serviceAccess.completeWarnFail')}
          </p>
          <div className="space-y-3">
            <p className="text-sm font-medium">{t('serviceAccess.checklistLabel')}</p>
            {items.map((line, index) => (
              <div key={index} className="flex items-center justify-between gap-3">
                <span className="text-sm">{line.item}</span>
                <div className="flex shrink-0 gap-1" role="group" aria-label={line.item}>
                  <Button
                    type="button"
                    size="sm"
                    variant={results[index] === true ? 'default' : 'outline'}
                    aria-pressed={results[index] === true}
                    className={cn(results[index] === true && 'bg-green-600 text-white hover:bg-green-600/90')}
                    onClick={() => mark(index, true)}
                  >
                    {t('serviceAccess.markPass')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={results[index] === false ? 'negative' : 'outline'}
                    aria-pressed={results[index] === false}
                    onClick={() => mark(index, false)}
                  >
                    {t('serviceAccess.markFail')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-notes">{t('serviceAccess.notesLabel')}</Label>
            <Textarea
              id="exam-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={2000}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={busy || !complete}
            onClick={() => onSubmit(results.map((value) => value === true), notes.trim() || undefined)}
          >
            {t('serviceAccess.complete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
