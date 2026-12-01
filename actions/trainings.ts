// actions/trainings.ts
// Server actions for trainings (FormEntry). Works for ANY template: SSM, PSI, ...
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireOrg } from "@/lib/auth";
import { getBuiltInTemplate, getTemplateById } from "@/lib/templates/load";
import { buildTemplateSchema, readTemplateValues } from "@/lib/templates/schema";
import { calculateNextDueDate } from "@/lib/templates/due-date";
import { toEntryData } from "@/lib/templates/entries";
import type { TemplateFormState } from "@/components/forms/TemplateForm";

// Where to go after saving: the employee's page
const employeePath = (companyId: string, employeeId: string) =>
  `/companies/${companyId}/employees/${employeeId}`;

// Next due date from the template's own interval (SSM 6 months, PSI 12...).
// null interval = this document doesn't repeat → no due date.
function nextDueFor(date: Date, intervalMonths: number | null) {
  return intervalMonths ? calculateNextDueDate(date, intervalMonths) : null;
}

export async function createTraining(
  companyId: string,
  employeeId: string,
  templateSlug: string, // which template, e.g. "ssm-training" or "psi-training"
  _prevState: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  const { orgId, userId } = await requireOrg();

  // Parent check: employee in this company, in this org
  const employee = await db.employee.findFirst({
    where: { id: employeeId, companyId, orgId },
    select: { id: true },
  });
  if (!employee) return { message: "Angajatul nu a fost găsit." };

  // Template loaded on the server by its slug, never from the browser
  const template = await getBuiltInTemplate(templateSlug);
  if (!template) return { message: "Tipul de instruire nu există." };

  const values = readTemplateValues(template.fields, formData);
  const parsed = buildTemplateSchema(template.fields).safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  // Every template requires "date", so after validation it's a real Date
  const date = parsed.data.date as Date;

  try {
    await db.formEntry.create({
      data: {
        orgId,
        employeeId,
        templateId: template.id,
        templateVersion: template.version, // which version of the form was used
        date, // real column: sorting + dashboard
        nextDueDate: nextDueFor(date, template.intervalMonths),
        status: "COMPLETED",
        data: toEntryData(parsed.data), // the other answers, as JSON
        createdBy: userId,
      },
    });
  } catch {
    return { message: "Nu am putut salva instruirea. Încearcă din nou.", values };
  }

  revalidatePath(employeePath(companyId, employeeId));
  redirect(employeePath(companyId, employeeId));
}

// Edit a training. Uses the SAME template version it was saved with.
export async function updateTraining(
  companyId: string,
  employeeId: string,
  entryId: string,
  _prevState: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  const { orgId } = await requireOrg();

  // The training must belong to this employee, this company, this org
  const entry = await db.formEntry.findFirst({
    where: { id: entryId, employeeId, orgId, employee: { companyId } },
    select: { templateId: true },
  });
  if (!entry) return { message: "Instruirea nu a fost găsită." };

  const template = await getTemplateById(entry.templateId, orgId);
  if (!template) return { message: "Șablonul acestei instruiri lipsește." };

  const values = readTemplateValues(template.fields, formData);
  const parsed = buildTemplateSchema(template.fields).safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const date = parsed.data.date as Date;

  try {
    await db.formEntry.updateMany({
      where: { id: entryId, employeeId, orgId },
      data: {
        date,
        nextDueDate: nextDueFor(date, template.intervalMonths), // recalculate: date may have changed
        data: toEntryData(parsed.data),
      },
    });
  } catch {
    return { message: "Nu am putut salva modificările. Încearcă din nou.", values };
  }

  revalidatePath(employeePath(companyId, employeeId));
  redirect(employeePath(companyId, employeeId));
}

// Delete a training. Same safety rule: id + employee + org.
export async function deleteTraining(companyId: string, employeeId: string, entryId: string) {
  const { orgId } = await requireOrg();

  await db.formEntry.deleteMany({
    where: { id: entryId, employeeId, orgId, employee: { companyId } },
  });

  revalidatePath(employeePath(companyId, employeeId));
  redirect(employeePath(companyId, employeeId));
}