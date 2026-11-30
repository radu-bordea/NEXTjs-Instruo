// .../trainings/[entryId]/edit/page.tsx
// Edit one training, with the form drawn from the template version it was saved with.

import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOrg } from "@/lib/auth";
import { getTemplateById } from "@/lib/templates/load";
import { toFormValues } from "@/lib/templates/entries";
import { updateTraining } from "@/actions/trainings";
import TemplateForm from "@/components/forms/TemplateForm";
import { toInputDate } from "@/lib/dates";

export const instant = false;

export default async function EditTrainingPage({
  params,
}: {
  params: Promise<{ id: string; employeeId: string; entryId: string }>;
}) {
  const { id, employeeId, entryId } = await params;
  const { orgId } = await requireOrg();

  const entry = await db.formEntry.findFirst({
    where: { id: entryId, employeeId, orgId, employee: { companyId: id } },
    include: { employee: { select: { firstName: true, lastName: true } } },
  });
  if (!entry) notFound();

  const template = await getTemplateById(entry.templateId, orgId);
  if (!template) notFound();

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-muted-foreground">
        {entry.employee.lastName} {entry.employee.firstName}
      </p>
      <h1 className="mb-6 text-2xl font-semibold">Editează instruirea</h1>
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <TemplateForm
          fields={template.fields}
          action={updateTraining.bind(null, id, employeeId, entry.id)}
          // JSON answers + the date column, as text for the inputs
          defaultValues={{ ...toFormValues(entry.data), date: toInputDate(entry.date) }}
          submitLabel="Salvează modificările"
          cancelHref={`/companies/${id}/employees/${employeeId}`}
        />
      </div>
    </div>
  );
}