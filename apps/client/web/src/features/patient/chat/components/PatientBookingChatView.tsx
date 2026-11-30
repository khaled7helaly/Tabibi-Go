"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, MessageSquare, Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { useToast } from "@/hooks/useToast";
import { formatDateTime } from "@/lib/utils/format";
import { extractErrorMessage } from "@/lib/utils/errors";
import type { BookingItem, PublicProviderSummary, ServiceItem } from "@/types";
import {
  patientChatService,
  type BookingChatMessage
} from "../services/patientChat.service";
import { chatMessageSchema } from "../schemas/chat.schemas";

const CHAT_ELIGIBLE = new Set(["confirmed", "upcoming", "in_progress", "completed"]);

export function PatientBookingChatView({ bookingId }: { bookingId: string }) {
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingItem | null>(null);
  const [messages, setMessages] = useState<BookingChatMessage[]>([]);
  const [endpointSupported, setEndpointSupported] = useState(true);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const bookingRes = await patientChatService.getBookingContext(bookingId);
        if (!active) return;
        setBooking(bookingRes.data);

        if (CHAT_ELIGIBLE.has(bookingRes.data.status)) {
          const msgRes = await patientChatService.fetchMessages(bookingId);
          if (!active) return;
          setMessages(msgRes.messages);
          setEndpointSupported(msgRes.endpointSupported);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [bookingId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = chatMessageSchema.safeParse({ content: draft });
    if (!parsed.success) {
      toast({
        variant: "error",
        title: parsed.error.issues[0]?.message || "Invalid message"
      });
      return;
    }

    setIsSending(true);
    try {
      const res = await patientChatService.sendMessage(
        bookingId,
        parsed.data.content
      );
      setMessages((prev) => [...prev, res.data]);
      setDraft("");
    } catch (err) {
      toast({
        variant: "error",
        title: "Message not delivered",
        description: extractErrorMessage(err)
      });
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !booking) {
    return <Alert variant="danger">{error || "Booking not found."}</Alert>;
  }

  const provider =
    typeof booking.providerId === "object" && booking.providerId !== null
      ? (booking.providerId as PublicProviderSummary)
      : null;
  const service =
    typeof booking.serviceId === "object" && booking.serviceId !== null
      ? (booking.serviceId as Partial<ServiceItem>)
      : null;

  const canChat = CHAT_ELIGIBLE.has(booking.status);

  return (
    <div className="space-y-6">
      <Link
        href={`/patient/bookings/${booking._id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Booking Details
      </Link>

      <PageHeader
        title={`Booking Chat — ${service?.title || "Home Care Visit"}`}
        badge={<StatusBadge status={booking.status} />}
        description={`Scheduled for ${formatDateTime(booking.scheduledAt)}`}
      />

      {!canChat ? (
        <Alert variant="warning" title="Chat unlocks after booking confirmation">
          Messaging becomes available once your provider confirms this booking.
          Current status: <strong>{booking.status}</strong>.
        </Alert>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center gap-3 bg-slate-50/70">
            <Avatar src={provider?.photoUrl} name={provider?.fullName} size="md" />
            <div>
              <CardTitle className="text-base">
                {provider?.fullName || "Healthcare Provider"}
              </CardTitle>
              <CardDescription>
                Visit coordinate &amp; care preparation thread
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-0">
            {!endpointSupported ? (
              <div className="p-6">
                <Alert variant="info" title="Chat Messaging Endpoint Pending">
                  Booking verification succeeded and chat access is unlocked for
                  this confirmed visit, however the live messaging endpoint (
                  <code>/api/bookings/{bookingId}/messages</code>) is not yet
                  exposed by the Client Express API.
                </Alert>
              </div>
            ) : null}

            <div className="min-h-72 max-h-112 space-y-3 overflow-y-auto p-6">
              {messages.length === 0 ? (
                <div className="flex h-52 flex-col items-center justify-center text-center text-slate-500">
                  <MessageSquare className="mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-700">
                    No messages yet
                  </p>
                  <p className="text-xs">
                    Coordinate visit arrival or home directions with your provider.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderRole === "patient";
                  return (
                    <div
                      key={msg._id}
                      className={`flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? "bg-teal-700 text-white"
                            : "bg-slate-100 text-slate-900"
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="mt-1 text-[11px] text-slate-400">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 p-4"
            >
              <Input
                aria-label="Write a message"
                placeholder={
                  endpointSupported
                    ? "Type a message to your provider..."
                    : "Messaging awaits backend chat endpoint..."
                }
                value={draft}
                disabled={!endpointSupported || isSending}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Button
                type="submit"
                disabled={!endpointSupported}
                isLoading={isSending}
              >
                {endpointSupported ? (
                  <>
                    <Send className="h-4 w-4" />
                    Send
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Unavailable
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
