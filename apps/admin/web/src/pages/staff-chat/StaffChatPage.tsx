/**
 * src/pages/staff-chat/StaffChatPage.tsx
 * ------------------------------------------------------------------
 * MOCK / DEMO ONLY (approved by the product owner as a UX preview, p30).
 * Staff-to-staff chat does not exist in the backend contract yet (no
 * conversation/message models, no endpoints, no realtime channel). This screen
 * renders fixed sample data from this file only: it makes no API calls and
 * nothing typed here is sent or saved anywhere. The amber banner on the screen
 * says the same to anyone who opens it.
 *
 * When the backend ships its chat endpoints, this page's layout becomes the
 * front of a real RTK Query slice; the mock threads below get deleted.
 */

import { useMemo, useRef, useState } from 'react'

import { MessagesSquare, Send, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------
// Fixed sample data (bilingual demo content, never leaves the browser)
// ------------------------------------------------------------------

interface MockMessage {
  id: string
  /** Staff id of the sender; 'me' is the signed-in staff viewing the demo. */
  from: 'me' | string
  text: { en: string; ar: string }
  time: { en: string; ar: string }
}

interface MockConversation {
  id: string
  name: { en: string; ar: string }
  role: { en: string; ar: string }
  messages: MockMessage[]
}

const DEMO_THREADS: MockConversation[] = [
  {
    id: 'c1',
    name: { en: 'Mona Adel', ar: 'منى عادل' },
    role: { en: 'Admin', ar: 'مسؤولة' },
    messages: [
      { id: 'm1', from: 'mona', text: { en: 'Morning! The verification queue is clear.', ar: 'صباح الخير! طابور التوثيق اتصفى.' }, time: { en: '09:12', ar: '٠٩:١٢' } },
      { id: 'm2', from: 'me', text: { en: 'Great, thanks for handling it.', ar: 'تمام، شكرًا لمتابعتك.' }, time: { en: '09:14', ar: '٠٩:١٤' } },
      { id: 'm3', from: 'mona', text: { en: 'Two provider applications still need your decision.', ar: 'لسه في طلبين لمقدمي خدمة محتاجين قرارك.' }, time: { en: '09:15', ar: '٠٩:١٥' } },
      { id: 'm4', from: 'me', text: { en: 'I will review them before noon.', ar: 'هراجعهم قبل الضهر.' }, time: { en: '09:16', ar: '٠٩:١٦' } },
    ],
  },
  {
    id: 'c2',
    name: { en: 'Sara Mahmoud', ar: 'سارة محمود' },
    role: { en: 'Super admin', ar: 'مسؤولة أولى' },
    messages: [
      { id: 'm5', from: 'sara', text: { en: 'Three top-ups are waiting for approval.', ar: 'في تلاتة شحنات رصيد مستنية اعتماد.' }, time: { en: '08:40', ar: '٠٨:٤٠' } },
      { id: 'm6', from: 'me', text: { en: 'On it, I will check the receipts now.', ar: 'حاضر، هراجع الإيصالات دلوقتي.' }, time: { en: '08:47', ar: '٠٨:٤٧' } },
    ],
  },
  {
    id: 'c3',
    name: { en: 'Weekend shift (3)', ar: 'وردية الأسبوع (٣)' },
    role: { en: 'Group', ar: 'مجموعة' },
    messages: [
      { id: 'm7', from: 'mona', text: { en: 'Who covers Sunday evening?', ar: 'مين هيغطي بليلة الحد؟' }, time: { en: 'Fri 18:02', ar: 'جمعة ١٨:٠٢' } },
      { id: 'm8', from: 'sara', text: { en: 'I can, until 11pm.', ar: 'أنا أقدر، لحد ١١ بالليل.' }, time: { en: 'Fri 18:20', ar: 'جمعة ١٨:٢٠' } },
      { id: 'm9', from: 'me', text: { en: 'Perfect, I will note it in the schedule.', ar: 'ممتاز، هسجلها في الجدول.' }, time: { en: 'Fri 18:31', ar: 'جمعة ١٨:٣١' } },
    ],
  },
]

const SENDER_LABEL: Record<string, { en: string; ar: string }> = {
  mona: { en: 'Mona', ar: 'منى' },
  sara: { en: 'Sara', ar: 'سارة' },
}

// ------------------------------------------------------------------
// Page
// ------------------------------------------------------------------

export function StaffChatPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'

  const [activeId, setActiveId] = useState(DEMO_THREADS[0].id)
  const [extra, setExtra] = useState<Record<string, MockMessage[]>>({})
  const [draft, setDraft] = useState('')
  const counter = useRef(0)

  const active = useMemo(
    () => DEMO_THREADS.find((c) => c.id === activeId) ?? DEMO_THREADS[0],
    [activeId],
  )
  const messages = useMemo(
    () => [...active.messages, ...(extra[active.id] ?? [])],
    [active, extra],
  )

  /** Demo echo: appends the draft to this screen's local state only. */
  const sendLocal = () => {
    const text = draft.trim()
    if (!text) return
    counter.current += 1
    const now: MockMessage = {
      id: `local-${counter.current}`,
      from: 'me',
      text: { en: text, ar: text },
      time: { en: t('staffChat.now'), ar: t('staffChat.now') },
    }
    setExtra((prev) => ({ ...prev, [active.id]: [...(prev[active.id] ?? []), now] }))
    setDraft('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('staffChat.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('staffChat.description')}</p>
      </div>

      {/* Demo notice: always visible, never dismissible, so nobody mistakes this
          screen for a working feature. */}
      <div
        role="note"
        className="flex items-start gap-2 rounded-[24px] border border-[#FCD34D] bg-[#FEF3C7] px-4 py-3 text-sm font-semibold text-[#7C2D12] dark:border-[#9A3412] dark:bg-[#7C2D12]/30 dark:text-[#FCD34D]"
      >
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{t('staffChat.demoBanner')}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <Card>
          <CardContent className="space-y-1 p-3">
            {DEMO_THREADS.map((c) => {
              const isActive = c.id === active.id
              const last = c.messages[c.messages.length - 1]
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-[#BFE0E4] dark:bg-[#123F46]'
                      : 'hover:bg-[#BFE0E4]/60 dark:hover:bg-[#123F46]/60',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#55E6AE] text-sm font-bold text-[#072027]"
                  >
                    {c.name[lang].trim().charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{c.name[lang]}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{last.time[lang]}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.role[lang]} · {last.text[lang]}
                    </span>
                  </span>
                </button>
              )
            })}
          </CardContent>
        </Card>

        {/* Thread */}
        <Card className="flex min-h-[480px] flex-col">
          <div className="flex items-center gap-3 border-b px-5 py-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#55E6AE] text-sm font-bold text-[#072027]"
            >
              {active.name[lang].trim().charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{active.name[lang]}</p>
              <p className="text-xs text-muted-foreground">{active.role[lang]}</p>
            </div>
            <span className="shrink-0 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#7C2D12] dark:border-[#9A3412] dark:bg-[#7C2D12]/30 dark:text-[#FCD34D]">
              {t('staffChat.demoChip')}
            </span>
          </div>

          <CardContent className="tabibi-scroll flex-1 space-y-3 overflow-y-auto p-5">
            {messages.map((m) => {
              const mine = m.from === 'me'
              return (
                <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[75%] rounded-3xl px-4 py-2.5 text-sm',
                      mine
                        ? 'bg-[#55E6AE] text-[#072027]'
                        : 'bg-[#E9F2F3] text-[#072027] dark:bg-[#123F46] dark:text-[#E9F2F3]',
                    )}
                  >
                    {!mine && active.id === 'c3' && (
                      <p className="mb-0.5 text-xs font-bold opacity-70">{SENDER_LABEL[m.from]?.[lang]}</p>
                    )}
                    <p>{m.text[lang]}</p>
                    <p className={cn('mt-1 text-[11px]', mine ? 'text-[#072027]/70' : 'text-muted-foreground')} dir="ltr">
                      {m.time[lang]}
                    </p>
                  </div>
                </div>
              )
            })}
          </CardContent>

          <form
            className="flex items-center gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault()
              sendLocal()
            }}
          >
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('staffChat.composerPlaceholder')}
              aria-label={t('staffChat.composerPlaceholder')}
              className="rounded-full"
            />
            <Button type="submit" size="sm" disabled={!draft.trim()} aria-label={t('staffChat.send')}>
              <Send className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              {t('staffChat.send')}
            </Button>
          </form>
        </Card>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MessagesSquare className="size-3.5" aria-hidden="true" />
        {t('staffChat.demoFootnote')}
      </p>
    </div>
  )
}
