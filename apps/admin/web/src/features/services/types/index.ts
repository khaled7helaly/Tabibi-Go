/**
 * src/features/services/types/index.ts
 * ------------------------------------------------------------------
 * TypeScript types for services module matching backend contracts exactly.
 */

// Service Catalog types
export interface ServiceCatalogProfession {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
}

export interface ServiceCatalogRequirements {
  minYearsExperience?: number;
  minRating?: number;
  requiredDocumentTypes?: string[];
}

export interface ServiceCatalogEligibility {
  minYearsExperience?: number;
  minRating?: number;
}

export interface ServiceCatalogDurationOption {
  minutes: number;
  labelAr: string;
  labelEn: string;
}

export interface ServiceCatalogPracticalChecklistItem {
  item: string;
  required: boolean;
}

export interface ServiceCatalogPriceReference {
  min?: number; // EGP
  max?: number; // EGP
  currency: 'EGP';
}

export interface ServiceCatalogItem {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  professionIds: string[];
  professions: ServiceCatalogProfession[];
  requirements: ServiceCatalogRequirements;
  practicalChecklist: ServiceCatalogPracticalChecklistItem[];
  requiresPracticalExam: boolean;
  durationOptions: ServiceCatalogDurationOption[];
  priceReference: ServiceCatalogPriceReference | null;
  eligibility: ServiceCatalogEligibility | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCatalogListParams {
  page?: number;
  limit?: number;
  professionId?: string;
  isActive?: 'true' | 'false' | 'all';
  q?: string;
}

export interface ServiceCatalogListResponse {
  catalogItems: ServiceCatalogItem[];
  total: number;
  page: number;
}

export interface ServiceCatalogCreateRequest {
  code: string;
  nameAr: string;
  nameEn: string;
  professionIds: string[];
  requirements?: ServiceCatalogRequirements;
  practicalChecklist?: ServiceCatalogPracticalChecklistItem[];
  requiresPracticalExam?: boolean;
  durationOptions?: ServiceCatalogDurationOption[];
  priceReference?: ServiceCatalogPriceReference | null;
  eligibility?: ServiceCatalogEligibility | null;
}

export interface ServiceCatalogUpdateRequest {
  nameAr?: string;
  nameEn?: string;
  professionIds?: string[];
  requirements?: ServiceCatalogRequirements | null;
  practicalChecklist?: ServiceCatalogPracticalChecklistItem[];
  requiresPracticalExam?: boolean;
  durationOptions?: ServiceCatalogDurationOption[];
  priceReference?: ServiceCatalogPriceReference | null;
  eligibility?: ServiceCatalogEligibility | null;
  isActive?: boolean;
}

// Service Cards types (read-only monitor)
export interface ServiceCardProvider {
  id: string;
  fullName: string;
}

export interface ServiceCardCatalog {
  id: string;
  code: string;
}

export interface ServiceCard {
  id: string;
  titleAr: string;
  titleEn: string;
  status: 'draft' | 'published' | 'unpublished';
  price: number | null; // EGP
  durationMinutes: number | null;
  publishedAt: string | null;
  provider: ServiceCardProvider | null;
  catalog: ServiceCardCatalog | null;
  createdAt: string;
}

export interface ServiceCardListParams {
  page?: number;
  limit?: number;
  status?: 'draft' | 'published' | 'unpublished' | 'all';
  catalogId?: string;
  providerId?: string;
}

export interface ServiceCardListResponse {
  cards: ServiceCard[];
  total: number;
  page: number;
}

// Service Access types (provider requests)
export type ServiceAccessStatus = 'requested' | 'in_assessment' | 'approved' | 'rejected' | 'revoked';

export interface ServiceAccessProvider {
  id: string;
  fullName: string;
  ratingAvg: number | null;
  ratingCount: number;
  profession: { code: string; nameAr: string } | null;
}

export interface ServiceAccessCatalog {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  requiresPracticalExam: boolean;
}

export interface ServiceAccessLatestExam {
  id: string;
  status: string;
  result: string;
  scheduledAt: string | null;
}

export interface ServiceAccessListItem {
  id: string;
  status: ServiceAccessStatus;
  requestedAt: string;
  reviewedAt: string | null;
  revokedAt: string | null;
  provider: ServiceAccessProvider | null;
  catalog: ServiceAccessCatalog | null;
  latestExam: ServiceAccessLatestExam | null;
}

export interface ServiceAccessListParams {
  page?: number;
  limit?: number;
  status?: ServiceAccessStatus | 'open' | 'all';
  catalogId?: string;
  providerId?: string;
}

export interface ServiceAccessListResponse {
  accesses: ServiceAccessListItem[];
  total: number;
  page: number;
}

// Service Access Detail types
export interface ServiceAccessDetailProvider {
  id: string;
  fullName: string;
  photoUrl: string | null;
  yearsOfExperience: number | null;
  ratingAvg: number | null;
  ratingCount: number;
  isApproved: boolean;
  profession: { id: string; code: string; nameAr: string; nameEn: string } | null;
  applicationId: string | null;
}

export interface ServiceAccessDetailCatalog {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  requirements: string[];
  practicalChecklist: ServiceCatalogPracticalChecklistItem[];
  requiresPracticalExam: boolean;
  durationOptions: ServiceCatalogDurationOption[];
  priceReference: ServiceCatalogPriceReference | null;
  eligibility: ServiceCatalogEligibility | null;
  isActive: boolean;
}

export interface ServiceAccessExam {
  id: string;
  examType: 'online' | 'offline';
  scheduledAt: string | null;
  meetingUrl: string | null;
  location: string | null;
  description: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  result: 'pending' | 'passed' | 'failed';
  notes: string | null;
  checklist: { item: string; passed: boolean | null }[];
  reviewedBy: { id: string; name: string; email: string; role: string } | null;
}

export interface ServiceAccessCard {
  id: string;
  status: 'draft' | 'published' | 'unpublished';
  price: number | null;
  durationMinutes: number | null;
  publishedAt: string | null;
}

export interface ServiceAccessBlocker {
  code: string;
  message: string;
}

export interface ServiceAccessDetail {
  access: {
    id: string;
    status: ServiceAccessStatus;
    requestedAt: string;
    reviewedAt: string | null;
    revokedAt: string | null;
    rejectionReason: string | null;
    revocationReason: string | null;
    reviewedBy: { id: string; name: string; email: string; role: string } | null;
    revokedBy: { id: string; name: string; email: string; role: string } | null;
  };
  provider: ServiceAccessDetailProvider | null;
  catalog: ServiceAccessDetailCatalog | null;
  exams: ServiceAccessExam[];
  card: ServiceAccessCard | null;
  blockers: ServiceAccessBlocker[];
  readyToApprove: boolean;
}

export type ServiceAccessDetailResponse = ServiceAccessDetail;

/**
 * Normalized result returned by service action handlers (RTK Query `.unwrap()` wrappers).
 * Handlers resolve to either a success payload or a failure with a message.
 */
export interface ServiceActionResult {
  success: boolean;
  error?: string;
}

// Practical Exam scheduling
export interface ScheduleExamRequest {
  examType: 'online' | 'offline';
  scheduledAt: string; // ISO date
  meetingUrl?: string; // required if online
  location?: string; // required if offline
  description?: string;
}

export interface ScheduleExamResponse {
  practicalExam: ServiceAccessExam;
}

export interface UpdateExamRequest {
  examType?: 'online' | 'offline';
  scheduledAt?: string;
  meetingUrl?: string | null;
  location?: string | null;
  description?: string | null;
}

export interface UpdateExamResponse {
  practicalExam: ServiceAccessExam;
}

export interface CompleteExamRequest {
  checklist: boolean[];
  notes?: string;
}

export interface CompleteExamResponse {
  practicalExam: ServiceAccessExam;
  access: { id: string; status: ServiceAccessStatus };
}

// Approve/Reject/Revoke responses
export interface ApproveAccessResponse {
  access: { id: string; status: 'approved' };
  card: { id: string; status: 'draft' | 'published' | 'unpublished' };
}

export interface RejectAccessResponse {
  access: {
    id: string;
    status: 'rejected';
    rejectionReason: string;
    reviewedAt: string;
    reviewedBy: { id: string; name: string; email: string; role: string } | null;
  };
}

export interface RevokeAccessRequest {
  revocationReason: string;
  currentPassword: string;
}

export interface RevokeAccessResponse {
  access: {
    id: string;
    status: 'revoked';
    revokedAt: string;
    revokedBy: { id: string; name: string; email: string; role: string } | null;
    revocationReason: string;
  };
}