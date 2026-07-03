import type { ElementSummary, FormSummary } from "../crawl/types.js";
import { isPotentiallyDestructive } from "../utils/selectors.js";
import { inferFormPurpose } from "./inferIntent.js";

export function buildFormSummary(raw: {
  action?: string;
  method?: string;
  fields: ElementSummary[];
  submitButtons: ElementSummary[];
  validationMessages: string[];
}): FormSummary {
  const labels = [
    ...raw.fields.map((field) => field.label ?? field.placeholder ?? field.name ?? field.text ?? ""),
    ...raw.submitButtons.map((button) => button.text ?? button.name ?? "")
  ].filter(Boolean);
  const inferred = inferFormPurpose(labels, raw.action);
  return {
    inferredPurpose: inferred.purpose,
    confidence: inferred.confidence,
    action: raw.action,
    method: raw.method,
    fields: raw.fields.map((field) => ({
      ...field,
      isPotentiallyDestructive: isPotentiallyDestructive(`${field.text ?? ""} ${field.label ?? ""} ${field.placeholder ?? ""}`)
    })),
    submitButtons: raw.submitButtons.map((button) => ({
      ...button,
      isPotentiallyDestructive: isPotentiallyDestructive(`${button.text ?? ""} ${button.name ?? ""}`)
    })),
    validationMessages: raw.validationMessages
  };
}
