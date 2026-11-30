import type { AuthTokens, AuthUser, UserRole } from "@/types";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponseData {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface VerifyResetResponseData {
  resetToken: string;
}
