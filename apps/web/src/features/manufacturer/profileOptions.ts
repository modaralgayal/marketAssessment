import { COUNTRIES } from "../../lib/countries";

export const COVERAGE_ITEMS: { key: string; label: string }[] = [
  { key: "pictures", label: "Product pictures" },
  { key: "logistics", label: "Logistical information / pallet loading" },
  { key: "usp", label: "Unique selling point" },
  { key: "shelfLife", label: "Product shelf life" },
];

// Reference-prototype option sets (mirror the manufacturer dashboard spec exactly).
// These are intentionally local so the public assessment form's shared option sets stay untouched.
export const REVENUE_PROFILE_OPTIONS = [
  { value: "UNDER_1M", label: "Under $1 million" },
  { value: "1_5M", label: "$1M – $5M" },
  { value: "5_10M", label: "$5M – $10M" },
  { value: "10_50M", label: "$10M – $50M" },
  { value: "50_100M", label: "$50M – $100M" },
  { value: "OVER_100M", label: "Over $100 million" },
  { value: "PREFER_NOT", label: "Prefer not to disclose" },
];

export const FROZEN_STORAGE_PROFILE_OPTIONS = [
  { value: "ALL", label: "Yes, all products" },
  { value: "SOME", label: "Yes, only some products" },
  { value: "NO", label: "No" },
  { value: "CONFIRM", label: "Confirm from catalogue" },
];

export const ADAPTABILITY_PROFILE_OPTIONS = [
  { value: "YES_FULL", label: "Yes – we adapt product specs, labels and packaging" },
  { value: "LABELS_PACKAGING", label: "Labels and packaging only" },
  { value: "CASE_BY_CASE", label: "Discuss it case by case" },
  { value: "NO", label: "No – our product is sold as-is" },
];

export const CAPACITY_PROFILE_OPTIONS = [
  { value: "YES", label: "Yes" },
  { value: "YES_VOLUMES", label: "Yes, subject to volumes" },
  { value: "CASE_BY_CASE", label: "Assess case by case" },
  { value: "NOT_CURRENT", label: "Not currently" },
];

export const CERT_PROFILE_OPTIONS = [
  { value: "Halal", label: "Halal" },
  { value: "BRCGS", label: "BRCGS" },
  { value: "IFS", label: "IFS" },
  { value: "FSSC 22000", label: "FSSC 22000" },
  { value: "ISO 22000", label: "ISO 22000" },
  { value: "ISO 9001", label: "ISO 9001" },
  { value: "HACCP", label: "HACCP" },
  { value: "Organic", label: "Organic" },
  { value: "Other", label: "Other" },
  { value: "None currently", label: "None currently" },
];

export const BRANDING_PROFILE_OPTIONS = [
  { value: "brandLed", label: "Brand-led approach. We invest in marketing and promoting our brand." },
  { value: "shared", label: "Shared investment approach. We invest in marketing and promotion if our partner commits to investing with us." },
  { value: "tradeSupport", label: "Marketing support approach. We provide limited marketing support to our partners." },
  { value: "priceLed", label: "Price-led approach. We provide the best price possible, and the client/partner handles marketing and promotion." },
  { value: "irrelevant", label: "This is irrelevant to our case." },
];

export const PRIVATE_LABEL_PROFILE_OPTIONS = [
  { value: "yesAll", label: "Yes. We can produce all our products as private label." },
  { value: "yesSpecific", label: "Yes. Only specific products can be produced as private label." },
  { value: "noBranded", label: "No. We sell only branded products." },
  { value: "noOpen", label: "No. But we are open to discuss it for certain clients/partners." },
];

export const SALES_CHANNEL_PROFILE_OPTIONS = [
  { value: "MODERN_RETAIL", label: "Modern retail / supermarkets" },
  { value: "TRADITIONAL_RETAIL", label: "Traditional retail" },
  { value: "WHOLESALE", label: "Wholesale" },
  { value: "HORECA", label: "HoReCa / foodservice" },
  { value: "ECOMMERCE", label: "E-commerce" },
  { value: "INDUSTRIAL", label: "Industrial / ingredients" },
];

// All countries / territories (worldwide list) — replaces the old GCC-only set.
export const TARGET_EXPORT_MARKET_OPTIONS = COUNTRIES.map((c) => ({ value: c, label: c }));


// ── Read-only (columnar) view helpers ────────────────────────────────────────

export function labelFor(
  options: ReadonlyArray<{ value: string; label: string }>,
  v?: string | null,
): string | undefined {
  if (!v) return undefined;
  return options.find((o) => o.value === v)?.label ?? v;
}
