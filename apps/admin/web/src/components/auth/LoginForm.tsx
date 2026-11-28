/**
 * src/components/auth/LoginForm.tsx
 * ------------------------------------------------------------------
 * Admin sign-in form.
 *
 * - Email and password validation (Zod + react-hook-form)
 * - Real API call through the auth context (no mocked data)
 * - Loading, error and disabled states
 * - Surfaces backend errors: invalid credentials, account lockout, rate limiting
 *
 * On success the backend either creates a session (straight to the dashboard) or asks for a two-factor
 * step; the auth context handles both and the router reacts to the resulting state.
 */

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, Eye, EyeOff, Loader, Lock, Mail } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

import { useAuth } from '@/hooks/useAuth'

type LoginFormData = { email: string; password: string }

export function LoginForm() {
  const { t } = useTranslation()
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoading, error, clearMfaState } = useAuth()

  const loginSchema = z.object({
    email: z.string().min(1, t('auth.emailRequired')).email(t('auth.emailInvalid')),
    password: z.string().min(1, t('auth.passwordRequired')),
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: LoginFormData) => {
    clearMfaState()
    await login(data.email, data.password)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle as="h1" className="text-2xl">{t('auth.signInTitle')}</CardTitle>
        <CardDescription>{t('auth.signInSubtitle')}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEE2E2] p-3 text-sm text-[#7F1D1D] dark:border-[#7F1D1D] dark:bg-[#7F1D1D]/30 dark:text-[#FECACA]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>
                {error}
                <span className="mt-1 block text-xs opacity-80">{t('auth.loginFailedInactiveHint')}</span>
              </span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">{t('auth.email')}</Label>
            <div className="relative">
              <Mail className="absolute start-3 top-3 h-4 w-4 text-[#33555C] dark:text-[#A8CDD2]" />
              <Input
                id="email"
                type="email"
                placeholder="you@tabibigo.com"
                className="ps-10"
                autoComplete="email"
                autoCapitalize="off"
                autoCorrect="off"
                disabled={isLoading}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="text-sm text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t('auth.password')}</Label>
            <div className="relative">
              <Lock className="absolute start-3 top-3 h-4 w-4 text-[#33555C] dark:text-[#A8CDD2]" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder={t('auth.passwordPlaceholder')}
                className="ps-10 pe-10"
                autoComplete="current-password"
                disabled={isLoading}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#33555C] transition-colors hover:bg-[#D7ECEF] hover:text-[#072027] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55E6AE] dark:text-[#A8CDD2] dark:hover:bg-[#123F46] dark:hover:text-white"
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="text-sm text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader className="mr-2 h-4 w-4 animate-spin" />
                {t('auth.signingIn')}
              </>
            ) : (
              t('auth.signIn')
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
