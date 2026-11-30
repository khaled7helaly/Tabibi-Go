export const API_ENDPOINTS = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    google: "/auth/google",
    refresh: "/auth/refresh-token",
    logout: "/auth/logout",
    me: "/auth/me",
    sendVerificationOtp: "/auth/send-verification-otp",
    verifyEmail: "/auth/verify-email",
    forgotPassword: "/auth/forgot-password",
    verifyPasswordReset: "/auth/verify-password-reset",
    resetPassword: "/auth/reset-password"
  },
  catalog: {
    serviceTypes: "/catalog/service-types",
    professions: "/catalog/professions"
  },
  profiles: {
    professions: "/profiles/professions",
    me: "/profiles/me",
    patient: "/profiles/patient",
    provider: "/profiles/provider"
  },
  services: {
    categories: "/services/categories",
    discover: "/services/discover",
    detail: (id: string) => `/services/${id}`
  },
  providers: {
    publicDetail: (id: string) => `/providers/${id}`
  },
  patient: {
    profile: "/patient/profile",
    verification: "/patient/verification",
    requests: "/requests",
    requestDetail: (id: string) => `/requests/${id}`,
    cancelRequest: (id: string) => `/requests/${id}/cancel`,
    acceptOffer: (requestId: string, offerId: string) =>
      `/requests/${requestId}/offers/${offerId}/accept`,
    bookings: "/bookings",
    bookingDetail: (id: string) => `/bookings/${id}`,
    cancelBooking: (id: string) => `/bookings/${id}/cancel`,
    rateBooking: (id: string) => `/bookings/${id}/rating`,
    answerTimeProposal: (id: string) => `/bookings/${id}/time-proposal`
  },
  provider: {
    profile: "/provider/profile",
    application: "/provider/application",
    applicationSubmit: "/provider/application/submit",
    documents: "/provider/documents",
    removeDocument: (id: string) => `/provider/documents/${id}`,
    assessments: "/provider/assessments",
    availableServices: "/provider/services/available",
    requestServiceAccess: "/provider/service-requests",
    services: "/provider/services",
    serviceDetail: (id: string) => `/provider/services/${id}`,
    publishService: (id: string) => `/provider/services/${id}/publish`,
    unpublishService: (id: string) => `/provider/services/${id}/unpublish`,
    bookings: "/provider/bookings",
    acceptBooking: (id: string) => `/provider/bookings/${id}/accept`,
    rejectBooking: (id: string) => `/provider/bookings/${id}/reject`,
    startBooking: (id: string) => `/provider/bookings/${id}/start`,
    completeBooking: (id: string) => `/provider/bookings/${id}/complete`,
    cancelBooking: (id: string) => `/provider/bookings/${id}/cancel`,
    proposeTime: (id: string) => `/provider/bookings/${id}/propose-time`,
    openRequests: "/provider/requests",
    requestDetail: (id: string) => `/provider/requests/${id}`,
    sendOffer: (requestId: string) => `/provider/requests/${requestId}/offers`,
    offers: "/provider/offers",
    withdrawOffer: (offerId: string) => `/provider/offers/${offerId}/withdraw`
  },
  documents: {
    requirements: "/documents/requirements",
    upload: "/documents/upload",
    uploadUrl: "/documents/upload-url",
    completeUpload: "/documents/complete-upload",
    myDocuments: "/documents/my-documents",
    detail: (id: string) => `/documents/${id}`,
    downloadUrl: (id: string) => `/documents/${id}/download-url`,
    download: (id: string) => `/documents/${id}/download`
  },
  uploads: {
    generic: "/uploads"
  },
  notifications: {
    list: "/notifications",
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: "/notifications/read-all"
  },
  chat: {
    bookingMessages: (bookingId: string) => `/bookings/${bookingId}/messages`
  }
} as const;
