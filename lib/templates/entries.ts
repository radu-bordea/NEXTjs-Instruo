// lib/templates/entries.ts
// Helpers to move between "validated form data" and "what we store in FormEntry".
// No database or server code here, so it's easy to test later.

import type { TemplateField } from "./types";

// Keys stored in real FormEntry columns, NOT in the JSON "data"
export const COLUMN_KEYS = ["date"] as const;

// Validated data → JSON-safe object for FormEntry.data
// (removes column fields, turns any Date into "YYYY-MM-DD")
export function toEntryData(parsed: Record<string, unknown>) {
  const data: Record<string, string | number | null> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if ((COLUMN_KEYS as readonly string[]).includes(key)) continue;
    if (value instanceof Date) data[key] = value.toISOString().slice(0, 10);
    else if (typeof value === "number" || typeof value === "string") data[key] = value;
    else data[key] = null;
  }
  return data;
}

// Saved JSON value → text for an input's defaultValue (used when editing)
export function toFormValues(data: unknown): Record<string, string> {
  const values: Record<string, string> = {};
  if (data && typeof data === "object") {
    for (const [key, value] of Object.entries(data)) {
      values[key] = value === null || value === undefined ? "" : String(value);
    }
  }
  return values;
}

// "PERIODIC" → "Periodică", using the template's options. Falls back to the raw value.
export function optionLabel(fields: TemplateField[], key: string, value: unknown) {
  const field = fields.find((f) => f.key === key);
  const option = field?.options?.find((o) => o.value === value);
  return option?.label ?? (value ? String(value) : "—");
}