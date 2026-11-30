export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export const STATUS_META: Record<string, StatusMeta> = {
  // Request statuses
  open: { label: "Open for Offers", tone: "info" },
  assigned: { label: "Provider Selected", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },

  // Offer statuses
  sent: { label: "Offer Sent", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
  locked: { label: "Locked", tone: "warning" },

  // Booking statuses
  pending_provider: { label: "Awaiting Provider", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  upcoming: { label: "Upcoming", tone: "info" },
  in_progress: { label: "In Progress", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  provider_rejected: { label: "Declined by Provider", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "danger" },

  // Verification / Application / Moderation
  none: { label: "Not Submitted", tone: "neutral" },
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "info" },
  under_review: { label: "Under Review", tone: "warning" },
  interview_required: { label: "Interview Scheduled", tone: "info" },
  pending: { label: "Pending Review", tone: "warning" },
  pending_review: { label: "Pending Review", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
  approved: { label: "Approved", tone: "success" },
  suspended: { label: "Suspended", tone: "danger" },

  // Publication
  published: { label: "Published", tone: "success" },
  hidden: { label: "Hidden", tone: "neutral" },
  archived: { label: "Archived", tone: "neutral" },

  // Service access
  not_requested: { label: "Not Requested", tone: "neutral" },
  requested: { label: "Access Requested", tone: "info" },
  in_assessment: { label: "In Assessment", tone: "warning" },
  revoked: { label: "Revoked", tone: "danger" }
};

export function getStatusMeta(status?: string | null): StatusMeta {
  if (!status) return { label: "Unknown", tone: "neutral" };
  return (
    STATUS_META[status] || {
      label: status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      tone: "neutral"
    }
  );
}
