import { REVENUE_OPTIONS } from "@mea/shared";
import { COUNTRIES } from "../../lib/countries";

// Revenue is capped at €300M+ for the form: the higher brackets and the free-text
// "Custom" option are dropped from the dropdown (the schema enum still allows them).
export const REVENUE_OPTIONS_CAPPED = REVENUE_OPTIONS.filter(
  (o) => !["R400M_PLUS", "R500M_1B", "R1B_PLUS", "CUSTOM"].includes(o.value),
) as unknown as ReadonlyArray<{ value: string; label: string }>;

export const COUNTRY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = COUNTRIES.map((c) => ({
  value: c,
  label: c,
}));

export const YES_NO: ReadonlyArray<{ value: boolean; label: string }> = [
  { value: true, label: "Yes" },
  { value: false, label: "No" },
];

// Human-readable names for each schema field, used to name the missing items
// in the "Please complete the following" banner so the user knows what's empty
// even when the offending field is scrolled out of view.

export const tabClass = (active: boolean) =>
  `rounded-full px-4 py-1.5 text-xs font-semibold transition ${
    active
      ? "bg-brand-teal text-white"
      : "border border-brand-line text-brand-ink hover:border-brand-teal hover:text-brand-teal"
  }`;

/** True when a draft holds no user answers (only the empty defaults). */
