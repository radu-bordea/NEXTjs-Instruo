// app/(dashboard)/companies/[id]/employees/[employeeId]/page.tsx
// One employee: details, plus one history section per document type (SSM, PSI...).

import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireOrg } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { deleteTraining } from "@/actions/trainings";
import { listBuiltInTemplates } from "@/lib/templates/load";
import { optionLabel } from "@/lib/templates/entries";
import { formatDate, getExpiryStatus, type ExpiryStatus } from "@/lib/dates";

export const instant = false;

// Badge for "next training due"
const dueBadge: Record<ExpiryStatus, { text: string; className: string }> = {
  none: { text: "—", className: "bg-muted text-muted-foreground" },
  expired: { text: "Expirată", className: "bg-destructive/10 text-destructive" },
  soon: { text: "Curând", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  ok: { text: "La zi", className: "bg-primary/10 text-primary" },
};

export default async function EmployeePage({
  params,
}: {
  params: Promise<{ id: string; employeeId: string }>;
}) {
  const { id, employeeId } = await params;
  const { orgId } = await requireOrg();

  const employee = await db.employee.findFirst({
    where: { id: employeeId, companyId: id, orgId },
    include: {
      company: { select: { name: true } },
      // Each entry also brings its template's slug, so we can group them
      entries: {
        where: { orgId },
        orderBy: { date: "desc" },
        include: { template: { select: { slug: true } } },
      },
    },
  });
  if (!employee) notFound();

  const templates = await listBuiltInTemplates();
  const base = `/companies/${id}/employees/${employee.id}`;

  // One section per template, each with only its own entries (still newest first)
  const sections = templates.map((template) => ({
    template,
    entries: employee.entries.filter((entry) => entry.template.slug === template.slug),
  }));

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href={`/companies/${id}`} className="text-sm text-muted-foreground hover:text-foreground">
            ← {employee.company.name}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">
            {employee.lastName} {employee.firstName}
          </h1>
          <p className="text-sm text-muted-foreground">{employee.jobTitle}</p>
        </div>
        <Link href={`${base}/edit`} className={buttonVariants({ variant: "outline" })}>
          <Pencil className="size-4" />
          Editează
        </Link>
      </div>

      {/* Summary: hire date, medical, and the next due date per template */}
      <dl className="grid gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-sm text-muted-foreground">Data angajării</dt>
          <dd className="font-medium">{formatDate(employee.hireDate)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Aviz medical până la</dt>
          <dd className="font-medium">{formatDate(employee.medicalFitUntil)}</dd>
        </div>
        {sections.map(({ template, entries }) => (
          <div key={template.slug}>
            <dt className="text-sm text-muted-foreground">Următoarea instruire {template.shortName}</dt>
            <dd className="font-medium">{formatDate(entries[0]?.nextDueDate)}</dd>
          </div>
        ))}
      </dl>

      {/* One history section per template */}
      {sections.map(({ template, entries }) => (
        <section key={template.slug} className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">
              Instruire {template.shortName} ({entries.length})
            </h2>
            {/* The type of training is chosen here: one button per template */}
            <Link
              href={`${base}/trainings/new?type=${template.slug}`}
              className={buttonVariants({ size: "sm" })}
            >
              <Plus className="size-4" />
              Instruire {template.shortName}
            </Link>
          </div>

          {entries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Nicio instruire {template.shortName} înregistrată.
            </div>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              {entries.map((entry) => {
                const data = (entry.data ?? {}) as Record<string, unknown>;
                const badge = dueBadge[getExpiryStatus(entry.nextDueDate)];
                return (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-4 p-4 even:bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {formatDate(entry.date)} · {optionLabel(template.fields, "trainingType", data.trainingType)}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {String(data.durationHours ?? "—")} ore · {optionLabel(template.fields, "result", data.result)} ·{" "}
                        {String(data.trainerName ?? "—")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`rounded-md px-2 py-1 text-xs font-medium ${badge.className}`}>
                        Următoarea: {formatDate(entry.nextDueDate)} · {badge.text}
                      </span>
                      <Link
                        href={`${base}/trainings/${entry.id}/edit`}
                        className={buttonVariants({ variant: "outline", size: "icon" })}
                        aria-label="Editează instruirea"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      <ConfirmDeleteButton
                        action={deleteTraining.bind(null, id, employee.id, entry.id)}
                        title={`Ștergi instruirea din ${formatDate(entry.date)}?`}
                        description="Instruirea va fi eliminată din istoricul angajatului. Acțiunea nu poate fi anulată."
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}