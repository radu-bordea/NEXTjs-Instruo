// lib/templates/index.ts
// All built-in templates. Add a new one here and in its own file; the seed picks it up.

import { ssmTrainingTemplate } from "./ssm-training";
import { psiTrainingTemplate } from "./psi-training";

export const builtInTemplates = [ssmTrainingTemplate, psiTrainingTemplate];

// The default when no type is chosen
export const DEFAULT_TEMPLATE_SLUG = ssmTrainingTemplate.slug;