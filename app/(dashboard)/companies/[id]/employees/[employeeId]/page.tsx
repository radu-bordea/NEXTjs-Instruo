// app/(dashboard)/companies/[id]/employees/[employeeId]/page.tsx
// One employee: their details and full training history (the digital training sheet).

import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireOrg } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import { getBuiltInTemplate } from "@/lib/templates/load";
import { optionLabel } from "@/lib/templates/entries";
import { formatDate, getExpiryStatus, type ExpiryStatus } from "@/lib/dates";

import { ClipboardList, Pencil } from "lucide-react"; // already there
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import { deleteTraining } from "@/actions/trainings";

export const instant = false;

// Badge for "next training due"
const dueBadge: Record<ExpiryStatus, { text: string; className: string }> = {
  none: { text: "—", className: "bg-muted text-muted-foreground" },
  expired: {
    text: "Expirată",
    className: "bg-destructive/10 text-destructive",
  },
  soon: {
    text: "Curând",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  },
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
      // Newest training first
      entries: { where: { orgId }, orderBy: { date: "desc" } },
    },
  });
  if (!employee) notFound();

  // For showing labels ("Periodică" instead of "PERIODIC")
  const template = await getBuiltInTemplate("ssm-training");
  const fields = template?.fields ?? [];

  // The most recent training decides the employee's current status
  const latest = employee.entries[0];
  const base = `/companies/${id}/employees/${employee.id}`;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/companies/${id}`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← {employee.company.name}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">
            {employee.lastName} {employee.firstName}
          </h1>
          <p className="text-sm text-muted-foreground">{employee.jobTitle}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`${base}/edit`}
            className={buttonVariants({ variant: "outline" })}
          >
            <Pencil className="size-4" />
            Editează
          </Link>
          <Link href={`${base}/trainings/new`} className={buttonVariants()}>
            <ClipboardList className="size-4" />
            Instruire nouă
          </Link>
        </div>
      </div>

      {/* Summary */}
      <dl className="grid gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted-foreground">Data angajării</dt>
          <dd className="font-medium">{formatDate(employee.hireDate)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">
            Aviz medical până la
          </dt>
          <dd className="font-medium">
            {formatDate(employee.medicalFitUntil)}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">
            Următoarea instruire
          </dt>
          <dd className="font-medium">{formatDate(latest?.nextDueDate)}</dd>
        </div>
      </dl>

      {/* Training history */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Istoric instruiri ({employee.entries.length})
        </h2>

        {employee.entries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nicio instruire înregistrată. Adaugă prima instruire.
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card shadow-sm">
            {employee.entries.map((entry) => {
              // data is JSON; we know its keys from the template
              const data = (entry.data ?? {}) as Record<string, unknown>;
              const badge = dueBadge[getExpiryStatus(entry.nextDueDate)];
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 even:bg-muted/40"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {formatDate(entry.date)} ·{" "}
                      {optionLabel(fields, "trainingType", data.trainingType)}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {String(data.durationHours ?? "—")} ore ·{" "}
                      {optionLabel(fields, "result", data.result)} ·{" "}
                      {String(data.trainerName ?? "—")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-medium ${badge.className}`}
                    >
                      Următoarea: {formatDate(entry.nextDueDate)} · {badge.text}
                    </span>
                    <Link
                      href={`${base}/trainings/${entry.id}/edit`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "icon",
                      })}
                      aria-label="Editează instruirea"
                    >
                      <Pencil className="size-4" />
                    </Link>
                    <ConfirmDeleteButton
                      action={deleteTraining.bind(
                        null,
                        id,
                        employee.id,
                        entry.id,
                      )}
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
    </div>
  );
}
