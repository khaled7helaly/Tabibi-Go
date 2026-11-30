import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { AuthUser } from "@/types";
import type {
  LoginCredentials,
  LoginResponseData,
  RegisterPayload,
  VerifyResetResponseData
} from "../types";

export const authService = {
  register(payload: RegisterPayload) {
    return apiRequest<{ user: AuthUser }>(API_ENDPOINTS.auth.register, {
      method: "POST",
      body: payload,
      skipAuth: true
    });
  },

  login(credentials: LoginCredentials) {
    return apiRequest<LoginResponseData>(API_ENDPOINTS.auth.login, {
      method: "POST",
      body: credentials,
      skipAuth: true
    });
  },

  sendVerificationOtp(email: string) {
    return apiRequest<null>(API_ENDPOINTS.auth.sendVerificationOtp, {
      method: "POST",
      body: { email },
      skipAuth: true
    });
  },

  verifyEmail(email: string, code: string) {
    return apiRequest<null>(API_ENDPOINTS.auth.verifyEmail, {
      method: "POST",
      body: { email, code },
      skipAuth: true
    });
  },

  forgotPassword(email: string) {
    return apiRequest<null>(API_ENDPOINTS.auth.forgotPassword, {
      method: "POST",
      body: { email },
      skipAuth: true
    });
  },

  verifyPasswordReset(email: string, code: string) {
    return apiRequest<VerifyResetResponseData>(
      API_ENDPOINTS.auth.verifyPasswordReset,
      {
        method: "POST",
        body: { email, code },
        skipAuth: true
      }
    );
  },

  resetPassword(resetToken: string, newPassword: string) {
    return apiRequest<null>(API_ENDPOINTS.auth.resetPassword, {
      method: "POST",
      body: { resetToken, newPassword },
      skipAuth: true
    });
  }
};
