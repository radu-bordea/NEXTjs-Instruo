// lib/templates/schema.test.ts
import { describe, it, expect } from "vitest";
import { buildTemplateSchema } from "./schema";
import { ssmTrainingTemplate } from "./ssm-training";

const schema = buildTemplateSchema(ssmTrainingTemplate.fields);

// A complete, valid form, as the browser would send it (all strings)
const validInput = {
  trainingType: "PERIODIC",
  date: "2026-12-01",
  durationHours: "1,5",
  material: "Legea 319/2006, primul ajutor",
  result: "PASSED",
  trainerName: "Ion Ionescu",
  verifierName: "",
};

describe("buildTemplateSchema (SSM training)", () => {
  it("accepts a valid form and converts the values", () => {
    const result = schema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.durationHours).toBe(1.5);        // "1,5" → number
    expect(result.data.date).toBeInstanceOf(Date);      // "2026-12-01" → Date
    expect(result.data.verifierName).toBeNull();        // optional + empty → null
  });

  it("rejects empty required fields", () => {
    const result = schema.safeParse({ ...validInput, trainingType: "", material: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a value that is not in the dropdown", () => {
    const result = schema.safeParse({ ...validInput, result: "HACKED" });
    expect(result.success).toBe(false);
  });

  it("rejects a duration above the maximum", () => {
    const result = schema.safeParse({ ...validInput, durationHours: "50" });
    expect(result.success).toBe(false);
  });
});