import { Button } from "../../components/ui/button";
import { Panel } from "../../components/ui/form-fields";
import type { ManufacturerProfileInput } from "../../lib/api";
import { COVERAGE_ITEMS, REVENUE_PROFILE_OPTIONS, FROZEN_STORAGE_PROFILE_OPTIONS, ADAPTABILITY_PROFILE_OPTIONS, BRANDING_PROFILE_OPTIONS, PRIVATE_LABEL_PROFILE_OPTIONS, CAPACITY_PROFILE_OPTIONS, SALES_CHANNEL_PROFILE_OPTIONS, labelFor } from "./profileOptions";

function ReadRow({
  label,
  value,
  full,
}: {
  label: string;
  value?: string | string[] | null;
  full?: boolean;
}) {
  if (value == null || value === "" || (Array.isArray(value) && value.length === 0)) return null;
  const text = Array.isArray(value) ? value.join(", ") : value;
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-brand-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-sm text-brand-ink">{text}</dd>
    </div>
  );
}

export function ProfileReadView({
  data,
  logoUrl,
  onEdit,
}: {
  data: ManufacturerProfileInput;
  logoUrl?: string | null;
  onEdit: () => void;
}) {
  const coverage = data.catalogueCoverage;
  const salesChannels = (data.salesChannels ?? [])
    .map((v) => labelFor(SALES_CHANNEL_PROFILE_OPTIONS, v) ?? v)
    .join(", ");

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={onEdit}>
          Edit profile
        </Button>
      </div>

      <Panel n="01" title="Company profile" subtitle="Basic information about your business.">
        <dl className="grid gap-3 sm:grid-cols-2">
          <ReadRow label="Company name" value={data.companyName} />
          <ReadRow label="Country" value={data.country} />
          <ReadRow label="Website" value={data.website} />
          <ReadRow label="Industry / product category" value={data.industryCategory} />
          <ReadRow label="Annual revenue" value={labelFor(REVENUE_PROFILE_OPTIONS, data.annualRevenue)} />
          <ReadRow label="Years in business" value={data.yearsInBusiness} />
          <ReadRow
            label="Export markets"
            value={data.exportCount != null ? String(data.exportCount) : undefined}
          />
          <ReadRow label="What is your company known for?" value={data.knownFor} full />
        </dl>
      </Panel>

      <Panel n="02" id="operations" title="Products and operations" subtitle="Your catalogue and how you support a new market.">
        <dl className="grid gap-3 sm:grid-cols-2">
          <ReadRow label="Frozen / chilled storage required?" value={labelFor(FROZEN_STORAGE_PROFILE_OPTIONS, data.frozenStorage)} />
          <ReadRow label="Label languages available" value={data.labelLanguages} />
          <ReadRow label="Valid certifications" value={data.certs?.join(", ")} />
          <ReadRow label="Product adaptability" value={labelFor(ADAPTABILITY_PROFILE_OPTIONS, data.productAdaptability)} />
          <ReadRow label="Branding & promotional approach" value={labelFor(BRANDING_PROFILE_OPTIONS, data.branding)} />
          <ReadRow label="Private label manufacturing" value={labelFor(PRIVATE_LABEL_PROFILE_OPTIONS, data.privateLabel)} />
          <ReadRow label="MOQ" value={data.moq} />
          <ReadRow label="Production capacity for new market" value={labelFor(CAPACITY_PROFILE_OPTIONS, data.productionCapacity)} />
          <ReadRow label="Lead time" value={data.leadTimes} />
          {coverage && (
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-brand-muted">
                Catalogue clearly shows
              </dt>
              <dd className="mt-0.5 text-sm text-brand-ink">
                {COVERAGE_ITEMS.map(
                  (i) => `${i.label}: ${coverage[i.key] ? "Yes" : "No"}`,
                ).join(" · ")}
              </dd>
            </div>
          )}
        </dl>
      </Panel>

      <Panel n="03" title="Target market" subtitle="Your export ambitions and channel priorities.">
        <dl className="grid gap-3 sm:grid-cols-2">
          <ReadRow label="Target export market" value={data.targetExportMarket} />
          <ReadRow label="Sales channels of interest" value={salesChannels || undefined} />
          <ReadRow label="Channel strategy" value={data.channelStrategy} full />
        </dl>
      </Panel>

      <Panel n="04" title="Decision-maker contact" subtitle="Who we'll speak with about the next steps.">
        <dl className="grid gap-3 sm:grid-cols-2">
          <ReadRow label="Full name" value={data.contactFullName} />
          <ReadRow label="Title / position" value={data.contactTitle} />
          <ReadRow label="Email address" value={data.contactEmail} />
          <ReadRow label="Phone number" value={data.contactPhone} />
          <ReadRow
            label="Dedicated export contact?"
            value={data.exportContact == null ? undefined : data.exportContact ? "Yes" : "No"}
          />
          <ReadRow label="Anything else" value={data.anythingElse} full />
        </dl>
      </Panel>

      <Panel n="05" title="Public profile" subtitle="What buyers see when your opportunity card is published.">
        <div className="flex items-center gap-4">
          <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-brand-line bg-brand-bg-alt">
            {logoUrl ? (
              <img src={logoUrl} alt="Company logo" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-brand-muted">No logo</span>
            )}
          </div>
          <p className="text-xs text-brand-muted">Your public logo, shown on your profile and marketplace cards.</p>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <ReadRow label="Public description" value={data.publicDescription} full />
        </dl>
      </Panel>
    </div>
  );
}
