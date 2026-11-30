import type {
  Address,
  BookingItem,
  OfferItem,
  PatientRequestItem
} from "@/types";

export interface CreatePatientRequestPayload {
  catalogId: string;
  description: string;
  address: Address;
  preferredTime: {
    from: string;
    to?: string | null;
  };
  budget?: number | null;
}

export interface PatientRequestDetailData {
  request: PatientRequestItem;
  offers: OfferItem[];
}

export interface AcceptOfferResponseData {
  request: PatientRequestItem;
  offer: OfferItem;
  booking: BookingItem;
}
