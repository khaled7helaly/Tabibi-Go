import React from "react";
import type { Metadata } from "next";
import { ProviderNotificationsView } from "@/features/provider/notifications/components/ProviderNotificationsView";

export const metadata: Metadata = {
  title: "Provider Notifications"
};

export default function ProviderNotificationsPage() {
  return <ProviderNotificationsView />;
}
