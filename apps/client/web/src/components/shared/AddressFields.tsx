"use client";

import React from "react";
import { EGYPT_GOVERNORATES } from "@/constants/locations";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { Address } from "@/types";

export function AddressFields({
  value,
  onChange,
  errors = {},
  idPrefix = "address"
}: {
  value: Address;
  onChange: (next: Address) => void;
  errors?: Partial<Record<keyof Address, string>>;
  idPrefix?: string;
}) {
  const update = (field: keyof Address, val: string) => {
    onChange({ ...value, [field]: val });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField
        id={`${idPrefix}-governorate`}
        label="Governorate"
        required
        error={errors.governorate}
      >
        <Select
          id={`${idPrefix}-governorate`}
          value={value.governorate}
          onChange={(e) => update("governorate", e.target.value)}
          hasError={Boolean(errors.governorate)}
        >
          <option value="">Select governorate</option>
          {EGYPT_GOVERNORATES.map((gov) => (
            <option key={gov} value={gov}>
              {gov}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        id={`${idPrefix}-city`}
        label="City / District"
        required
        error={errors.city}
      >
        <Input
          id={`${idPrefix}-city`}
          placeholder="e.g. Nasr City, Maadi, Dokki"
          value={value.city}
          onChange={(e) => update("city", e.target.value)}
          hasError={Boolean(errors.city)}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-street`}
        label="Street Address"
        required
        error={errors.street}
        className="sm:col-span-2"
      >
        <Input
          id={`${idPrefix}-street`}
          placeholder="Street name and nearest landmark"
          value={value.street}
          onChange={(e) => update("street", e.target.value)}
          hasError={Boolean(errors.street)}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-building`}
        label="Building Number"
        error={errors.buildingNumber}
      >
        <Input
          id={`${idPrefix}-building`}
          placeholder="e.g. 14"
          value={value.buildingNumber || ""}
          onChange={(e) => update("buildingNumber", e.target.value)}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-apartment`}
        label="Apartment / Floor"
        error={errors.apartmentNumber}
      >
        <Input
          id={`${idPrefix}-apartment`}
          placeholder="e.g. Floor 3, Apt 6"
          value={value.apartmentNumber || ""}
          onChange={(e) => update("apartmentNumber", e.target.value)}
        />
      </FormField>

      <FormField
        id={`${idPrefix}-notes`}
        label="Location Notes"
        hint="Optional directions for the home-visit practitioner"
        className="sm:col-span-2"
      >
        <Textarea
          id={`${idPrefix}-notes`}
          rows={2}
          placeholder="Gate code, entrance details, or nearby landmark..."
          value={value.locationNotes || ""}
          onChange={(e) => update("locationNotes", e.target.value)}
        />
      </FormField>
    </div>
  );
}
