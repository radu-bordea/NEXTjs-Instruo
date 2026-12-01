// lib/templates/psi-training.ts
// Individual fire-safety / emergency-situations training sheet (PSI / SU).
// Kept on a separate sheet from SSM. Same structure, different content and interval.

import type { FormTemplateDefinition } from "./types";

export const psiTrainingTemplate: FormTemplateDefinition = {
  slug: "psi-training",
  name: "Fișă de instruire individuală PSI / SU",
  shortName: "PSI",
  version: 1,
  // TODO: confirm the PSI periodic interval with the consultant.
  intervalMonths: 12,
  fields: [
    {
      key: "trainingType",
      label: "Tip instruire",
      type: "select",
      required: true,
      options: [
        { value: "INTRODUCTORY", label: "Introductiv-generală" },
        { value: "ON_THE_JOB", label: "La locul de muncă" },
        { value: "PERIODIC", label: "Periodică" },
        { value: "ADDITIONAL", label: "Suplimentară" },
      ],
    },
    { key: "date", label: "Data instruirii", type: "date", required: true },
    { key: "durationHours", label: "Durata (ore)", type: "number", required: true, min: 0.5, max: 40 },
    {
      key: "material",
      label: "Materialul prezentat",
      type: "textarea",
      required: true,
      placeholder: "Prevenirea incendiilor, folosirea stingătoarelor, planul de evacuare...",
      max: 2000,
    },
    {
      key: "result",
      label: "Rezultatul verificării",
      type: "select",
      required: true,
      options: [
        { value: "PASSED", label: "Admis" },
        { value: "FAILED", label: "Respins" },
      ],
    },
    { key: "trainerName", label: "Instruirea efectuată de", type: "text", required: true, placeholder: "Nume și prenume", max: 120 },
    { key: "verifierName", label: "Instruirea verificată de", type: "text", required: false, placeholder: "Nume și prenume", max: 120 },
  ],
};