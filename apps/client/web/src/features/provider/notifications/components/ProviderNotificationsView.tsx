"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tabs } from "@/components/ui/Tabs";
import { Pagination } from "@/components/shared/Pagination";
import { PageHeader } from "@/components/shared/PageHeader";
import { usePagination } from "@/hooks/usePagination";
import { useToast } from "@/hooks/useToast";
import { formatRelativeTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { NotificationItem, PaginationMeta } from "@/types";
import { providerNotificationsService } from "../services/providerNotifications.service";

function resolveProviderNotificationHref(n: NotificationItem): string | null {
  if (n.referenceType === "booking" && n.referenceId) {
    return `/provider/bookings/${n.referenceId}`;
  }
  if (n.referenceType === "request" && n.referenceId) {
    return `/provider/applications/${n.referenceId}`;
  }
  if (n.referenceType === "offer") {
    return `/provider/applications`;
  }
  if (n.referenceType === "application" || n.referenceType === "verification") {
    return `/provider/documents`;
  }
  return null;
}

export function ProviderNotificationsView() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const { page, setPage, resetPage } = usePagination(1);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await providerNotificationsService.list({
        page,
        limit: 15,
        unreadOnly: filter === "unread" ? true : undefined
      });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    let active = true;
    providerNotificationsService
      .list({
        page,
        limit: 15,
        unreadOnly: filter === "unread" ? true : undefined
      })
      .then((res) => {
        if (!active) return;
        setItems(res.data || []);
        setUnreadCount(res.unreadCount || 0);
        setPagination(res.pagination || null);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, page]);

  const handleMarkRead = async (id: string) => {
    try {
      await providerNotificationsService.markRead(id);
      await load();
    } catch (err) {
      toast({ variant: "error", title: extractErrorMessage(err) });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await providerNotificationsService.markAllRead();
      toast({ variant: "success", title: "All notifications marked as read" });
      await load();
    } catch (err) {
      toast({ variant: "error", title: extractErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Notifications"
        description="Updates on booking requests, offer selections, document reviews, and clinical assessments."
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          ) : null
        }
      />

      <Tabs
        options={[
          { value: "all", label: "All Notifications" },
          { value: "unread", label: "Unread", count: unreadCount }
        ]}
        value={filter}
        onChange={(next) => {
          setFilter(next);
          resetPage();
        }}
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="You are all caught up on your clinical practice updates."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const href = resolveProviderNotificationHref(item);
            return (
              <Card
                key={item._id}
                className={
                  item.isRead ? "bg-white" : "border-teal-300 bg-teal-50/30"
                }
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!item.isRead ? (
                        <span className="h-2 w-2 rounded-full bg-teal-600" />
                      ) : null}
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <span className="text-xs text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{item.body}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {href ? (
                      <Link href={href}>
                        <Button variant="outline" size="sm">
                          Open
                        </Button>
                      </Link>
                    ) : null}
                    {!item.isRead ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMarkRead(item._id)}
                      >
                        Mark Read
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
