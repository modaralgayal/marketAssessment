import type { OpportunityStatus } from "../../lib/api";

export const PARTNER_TYPES = [
  "Distributor / importer",
  "Retailer",
  "Wholesaler",
  "Foodservice partner",
  "Private-label buyer",
  "Industrial buyer",
  "Other",
];

export const OPP_CHANNELS = [
  "Modern retail / supermarkets",
  "Traditional retail",
  "Wholesale",
  "HoReCa / foodservice",
  "Ecommerce",
  "Industrial / ingredients",
];

export const CARD_STATUS_OPTIONS = [
  "Draft",
  "Internal review",
  "Publish",
  "Pause",
];

/** The status labels the editor exposes — these match the shared schema's `status` enum.
 *  "Delete" is a separate destructive action, not a persisted status. */
export type CardStatusLabel =
  | "Draft"
  | "Internal review"
  | "Publish"
  | "Pause";

/** Map the internal enum back to the editor's status label. */
export function statusToLabel(status?: OpportunityStatus): CardStatusLabel {
  if (status === "POSTED") return "Publish";
  if (status === "IN_REVIEW") return "Internal review";
  if (status === "PAUSED") return "Pause";
  return "Draft";
}
