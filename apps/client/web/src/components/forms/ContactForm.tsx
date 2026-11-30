"use client";

import React, { useState } from "react";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Alert } from "@/components/ui/Alert";
import { FormField } from "@/components/forms/FormField";
import { emailSchema } from "@/lib/validations/common";
import { siteConfig } from "@/config/site";

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name."),
  email: emailSchema,
  subject: z.string().trim().min(3, "Please enter a brief subject."),
  message: z.string().trim().min(10, "Message must be at least 10 characters.")
});

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ fullName, email, subject, message });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitted(true);
    const mailto = `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(
      `[Tabibi Go Support] ${parsed.data.subject}`
    )}&body=${encodeURIComponent(
      `From: ${parsed.data.fullName} (${parsed.data.email})\n\n${parsed.data.message}`
    )}`;
    window.location.href = mailto;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send us a message</CardTitle>
        <CardDescription>
          Our patient and practitioner support team responds within one business day.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {submitted ? (
          <Alert variant="success" title="Email draft prepared">
            Your message has been formatted for {siteConfig.supportEmail}. If your
            email client did not open automatically, email us directly at{" "}
            <a href={`mailto:${siteConfig.supportEmail}`} className="font-semibold underline">
              {siteConfig.supportEmail}
            </a>
            .
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <FormField id="contact-name" label="Full Name" required error={errors.fullName}>
            <Input
              id="contact-name"
              placeholder="Your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              hasError={Boolean(errors.fullName)}
            />
          </FormField>

          <FormField id="contact-email" label="Email Address" required error={errors.email}>
            <Input
              id="contact-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(errors.email)}
            />
          </FormField>

          <FormField id="contact-subject" label="Subject" required error={errors.subject}>
            <Input
              id="contact-subject"
              placeholder="How can we help?"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              hasError={Boolean(errors.subject)}
            />
          </FormField>

          <FormField id="contact-message" label="Message" required error={errors.message}>
            <Textarea
              id="contact-message"
              rows={4}
              placeholder="Tell us about your inquiry..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              hasError={Boolean(errors.message)}
            />
          </FormField>

          <Button type="submit" className="w-full sm:w-auto">
            Compose Support Email
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
