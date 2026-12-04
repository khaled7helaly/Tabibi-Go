'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@/i18n/navigation';
import { AUTH_ROUTES } from '../constants';
import { authApi } from '../services/auth-api';
import { flowStore } from '../store/flow-store';

export const useRegister = () => useMutation({ mutationFn: authApi.register });
export const useLogin = () => useMutation({ mutationFn: authApi.login });
export const useGoogleSignIn = () => useMutation({ mutationFn: authApi.googleSignIn });
export const useForgotPassword = () => useMutation({ mutationFn: authApi.forgotPassword });
export const useVerifyPasswordReset = () => useMutation({ mutationFn: authApi.verifyPasswordReset });
export const useResetPassword = () => useMutation({ mutationFn: authApi.resetPassword });
export const useRequestOtp = () => useMutation({ mutationFn: authApi.requestOtp });
export const useVerifyEmail = () => useMutation({ mutationFn: authApi.verifyEmail });

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      queryClient.clear();
      flowStore.reset();
      router.replace(AUTH_ROUTES.login);
      router.refresh();
    },
  });
}
