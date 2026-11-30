export type UserRole = "patient" | "provider";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiErrorItem {
  field?: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  code?: string;
  data: T;
  pagination?: PaginationMeta;
  unreadCount?: number;
  errors?: ApiErrorItem[];
}

export interface ServiceArea {
  governorate: string;
  city: string;
}

export interface Address {
  governorate: string;
  city: string;
  street: string;
  buildingNumber?: string;
  apartmentNumber?: string;
  locationNotes?: string;
}

export interface Profession {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  code?: string;
  nameAr?: string;
  nameEn?: string;
}

export interface ServiceCategory {
  _id: string;
  name: string;
  description?: string;
  professionId?: string | Profession;
}

export interface ServiceCatalogItem {
  _id: string;
  name: string;
  description?: string;
  professionId: string | Profession;
  durationOptions?: number[];
  priceReference?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  isActive?: boolean;
}

export interface PublicProviderSummary {
  _id?: string;
  id?: string;
  fullName: string;
  photoUrl?: string | null;
  bio?: string;
  yearsOfExperience?: number;
  serviceArea?: ServiceArea[];
  ratingAvg?: number;
  ratingCount?: number;
  professionId?: Profession | string;
  profession?: Profession;
  isApproved?: boolean;
}

export interface ServiceItem {
  _id: string;
  providerId: string | PublicProviderSummary;
  professionId: string | Profession;
  categoryId?: string | ServiceCategory | null;
  catalogId?: string | ServiceCatalogItem | null;
  title: string;
  description: string;
  price: number;
  currency: string;
  durationMinutes: number;
  serviceAreas: ServiceArea[];
  serviceImage?: string | null;
  publicationStatus: "draft" | "published" | "hidden" | "archived";
  moderationStatus:
    | "pending_review"
    | "under_review"
    | "approved"
    | "rejected"
    | "suspended";
  rejectionReason?: string | null;
  suspensionReason?: string | null;
  publishedAt?: string | null;
  createdAt?: string;
}

export interface PatientProfile {
  _id: string;
  userId: string;
  fullName: string;
  dateOfBirth?: string | null;
  gender?: "male" | "female";
  location?: {
    governorate?: string;
    city?: string;
    address?: string;
  };
  healthInfo?: {
    conditions?: string[];
    allergies?: string[];
    notes?: string;
  };
  identityStatus: "none" | "pending" | "verified" | "rejected";
  createdAt?: string;
  updatedAt?: string;
}

export interface ProviderEducation {
  degree: string;
  institution: string;
  graduationYear?: number;
}

export interface ProviderCertification {
  name: string;
  issuer: string;
  certificateUrl?: string;
}

export type Weekday =
  | "saturday"
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday";

export interface ProviderAvailabilitySlot {
  day: Weekday;
  startTime: string;
  endTime: string;
}

export interface ProviderProfile {
  _id: string;
  userId: string;
  professionId?: string | Profession | null;
  fullName: string;
  photoUrl?: string | null;
  bio?: string;
  yearsOfExperience: number;
  education?: ProviderEducation[];
  certifications?: ProviderCertification[];
  serviceArea?: ServiceArea[];
  availability?: ProviderAvailabilitySlot[];
  isApproved: boolean;
  ratingAvg: number;
  ratingCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PatientRequestItem {
  _id: string;
  patientId: string;
  patientUserId: string;
  catalogId: string | ServiceCatalogItem;
  description: string;
  address: Partial<Address>;
  preferredTime: {
    from: string;
    to?: string | null;
  };
  budget?: number | null;
  status: "open" | "assigned" | "cancelled" | "expired";
  expiresAt: string;
  cancellationReason?: string | null;
  assignedOfferId?: string | null;
  assignedBookingId?: string | null;
  offersCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface OfferItem {
  _id: string;
  requestId: string | PatientRequestItem;
  providerId: string | PublicProviderSummary;
  providerUserId: string;
  price: number;
  message?: string | null;
  availableAt: string;
  durationMinutes: number;
  status: "sent" | "accepted" | "rejected" | "withdrawn" | "locked";
  withdrawnAt?: string | null;
  acceptedAt?: string | null;
  createdAt: string;
}

export type BookingStatus =
  | "pending_provider"
  | "confirmed"
  | "upcoming"
  | "in_progress"
  | "completed"
  | "provider_rejected"
  | "cancelled";

export interface TimeProposalItem {
  _id: string;
  bookingId: string;
  proposerUserId: string;
  proposerRole: "provider" | "patient";
  originalScheduledAt: string;
  proposedScheduledAt: string;
  status: "pending" | "accepted" | "declined" | "cancelled" | "expired";
  expiresAt: string;
  actionReason?: string | null;
  decidedAt?: string | null;
}

export interface BookingRatingItem {
  _id: string;
  bookingId: string;
  stars: number;
  comment?: string | null;
  createdAt: string;
}

export interface BookingItem {
  _id: string;
  patientId: string | Partial<PatientProfile>;
  patientUserId: string;
  providerId: string | PublicProviderSummary;
  providerUserId: string;
  serviceId: string | Partial<ServiceItem>;
  catalogId?: string | ServiceCatalogItem | null;
  scheduledAt: string;
  durationMinutes: number;
  address: Address;
  patientNotes?: string | null;
  priceSnapshot: number;
  currencySnapshot: string;
  status: BookingStatus;
  bookingType: "direct" | "from_offer";
  offerId?: string | null;
  requestId?: string | null;
  rejectionReason?: string | null;
  cancelledBy?: "patient" | "provider" | "admin" | "system" | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  completedAt?: string | null;
  ratingId?: string | BookingRatingItem | null;
  timeProposalId?: string | TimeProposalItem | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  role: "patient" | "provider" | "admin" | "all";
  type: string;
  title: string;
  body: string;
  referenceType?:
    | "booking"
    | "request"
    | "offer"
    | "verification"
    | "application"
    | "topup"
    | "system"
    | null;
  referenceId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface UserDocumentItem {
  _id?: string;
  id?: string;
  documentType: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  status: "pending_review" | "approved" | "rejected";
  rejectionReason?: string | null;
  version?: number;
  uploadedAt?: string;
  reviewedAt?: string | null;
  fileUrl?: string;
}

export interface DocumentRequirementItem {
  documentType: string;
  legacyType?: string | null;
  label: string;
  category: "legal_mandatory" | "platform_policy";
  authority?: string | null;
  required: boolean;
  allowMultiple: boolean;
  description: string;
  isUploaded: boolean;
  uploadCount: number;
  status: "missing" | "pending_review" | "approved" | "rejected";
  documentId?: string | null;
  uploadedAt?: string | null;
  rejectionReason?: string | null;
  documents: Array<{
    id: string;
    originalFileName: string;
    status: "pending_review" | "approved" | "rejected";
    version?: number;
    uploadedAt?: string;
  }>;
}

export interface ProviderApplicationItem {
  _id: string;
  providerId: string;
  professionId?: string | null;
  licenseNumber: string;
  licenseExpiry: string;
  status:
    | "draft"
    | "submitted"
    | "under_review"
    | "interview_required"
    | "approved"
    | "rejected";
  decisionReason?: string | null;
  submittedAt?: string | null;
}
