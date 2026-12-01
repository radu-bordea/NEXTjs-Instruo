// lib/templates/load.ts
// Reads templates from the database (saved by the seed script).

import "server-only";
import { db } from "@/lib/db";
import type { TemplateField } from "./types";

type TemplateRow = {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  version: number;
  intervalMonths: number | null;
  fields: unknown;
};

// Database row → the shape the app uses
function toTemplate(row: TemplateRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.shortName ?? row.name,
    version: row.version,
    intervalMonths: row.intervalMonths,
    fields: row.fields as TemplateField[],
  };
}

export type LoadedTemplate = ReturnType<typeof toTemplate>;

// Newest version of one built-in template
export async function getBuiltInTemplate(slug: string) {
  const row = await db.formTemplate.findFirst({
    where: { slug, orgId: null },
    orderBy: { version: "desc" },
  });
  return row ? toTemplate(row) : null;
}

// Newest version of EVERY built-in template, in a fixed order (by slug)
export async function listBuiltInTemplates() {
  const rows = await db.formTemplate.findMany({
    where: { orgId: null },
    orderBy: [{ slug: "asc" }, { version: "desc" }],
  });
  // Rows are sorted newest-first per slug, so keep only the first of each slug
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.slug) && seen.add(row.slug)).map(toTemplate);
}

// The exact template (and version) an entry was saved with
export async function getTemplateById(id: string, orgId: string) {
  const row = await db.formTemplate.findFirst({
    where: { id, OR: [{ orgId: null }, { orgId }] },
  });
  return row ? toTemplate(row) : null;
}