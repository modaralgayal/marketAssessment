import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import {
  fetchManufacturerProfile,
  upsertManufacturerProfile,
  uploadManufacturerCatalogue,
  addManufacturerCatalogueLink,
  fetchManufacturerCatalogueFileUrl,
  deleteManufacturerCatalogueFile,
  uploadManufacturerLogo,
  deleteManufacturerLogo,
  ApiError,
  type ManufacturerProfileInput,
  type ManufacturerFileInfo,
} from "../../lib/api";
import { Field, TextField, SelectField, CheckboxGroup, RadioGroup, Panel } from "../../components/ui/form-fields";
import { CERT_PROFILE_OPTIONS, REVENUE_PROFILE_OPTIONS, FROZEN_STORAGE_PROFILE_OPTIONS, ADAPTABILITY_PROFILE_OPTIONS, BRANDING_PROFILE_OPTIONS, PRIVATE_LABEL_PROFILE_OPTIONS, CAPACITY_PROFILE_OPTIONS, SALES_CHANNEL_PROFILE_OPTIONS, TARGET_EXPORT_MARKET_OPTIONS, COVERAGE_ITEMS } from "./profileOptions";
import { ProfileReadView } from "./ManufacturerProfileView";





function CatalogueCoverage({
  value,
  onChange,
}: {
  value: Record<string, boolean> | undefined;
  onChange: (v: Record<string, boolean>) => void;
}) {
  const current = value ?? {};
  const setItem = (key: string, val: boolean) => onChange({ ...current, [key]: val });
  return (
    <div className="space-y-1.5">
      <Label>Does your catalogue clearly show the following? <span className="text-brand-teal">*</span></Label>
      <div className="divide-y divide-brand-line rounded-lg border border-brand-line">
        {COVERAGE_ITEMS.map((item) => {
          const state = current[item.key];
          return (
            <div key={item.key} className="flex items-center justify-between px-3 py-2 text-sm text-brand-ink">
              <span>{item.label}</span>
              <div className="flex gap-1">
                {["Yes", "No"].map((opt) => {
                  const val = opt === "Yes";
                  const active = state === val;
                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setItem(item.key, val)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-brand-teal text-white"
                          : "border border-brand-line text-brand-muted hover:bg-brand-bg-alt"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CatalogueUpload({ files }: { files: ManufacturerFileInfo[] }) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["manufacturer-profile"] });

  const upload = useMutation({
    mutationFn: (f: File) => uploadManufacturerCatalogue(f),
    onSuccess: () => {
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Upload failed."),
  });
  const addLink = useMutation({
    mutationFn: () => addManufacturerCatalogueLink(linkUrl.trim()),
    onSuccess: () => {
      setErr(null);
      setLinkUrl("");
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Could not add link."),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteManufacturerCatalogueFile(id),
    onSuccess: () => {
      setErr(null);
      refresh();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Remove failed."),
  });

  const open = async (f: ManufacturerFileInfo) => {
    if (f.kind === "link" && f.url) {
      window.open(f.url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const { url } = await fetchManufacturerCatalogueFileUrl(f.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not open file.");
    }
  };

  return (
    <div className="space-y-3">
      {/* Dashed upload zone — mirrors the manufacturer dashboard prototype. */}
      <div className="rounded-xl border-2 border-dashed border-brand-line bg-brand-bg-alt/40 px-4 py-6 text-center">
        <p className="text-sm font-medium text-brand-ink">Attach your catalogue or price list</p>
        <p className="mt-1 text-xs text-brand-muted">Keep product information in your documents.</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <label className="cursor-pointer rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-teal-dark">
            {uploading ? "Uploading…" : "↑ Attach a PDF"}
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setUploading(true);
                  try {
                    await upload.mutateAsync(f);
                  } finally {
                    setUploading(false);
                  }
                }
                e.target.value = "";
              }}
            />
          </label>
          <div className="flex items-center gap-1">
            <input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://… catalogue or price list"
              className="h-9 w-64 rounded-lg border border-brand-line bg-white px-2 text-sm text-brand-ink outline-none focus:border-brand-teal"
            />
            <Button size="sm" variant="outline" disabled={!linkUrl.trim() || addLink.isPending} onClick={() => addLink.mutate()}>
              Add link
            </Button>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-brand-muted">PDF files, up to 15 MB each · You can also add a link below.</p>
      </div>

      {files.length > 0 && (
        <ul className="divide-y divide-brand-line rounded-lg border border-brand-line">
          {files.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate text-brand-ink">{f.originalName}</p>
                <p className="text-[11px] uppercase tracking-wide text-brand-muted">
                  {f.kind === "link" ? "Catalogue link" : "PDF attachment"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button className="text-xs font-medium text-brand-teal hover:underline" onClick={() => open(f)}>
                  {f.kind === "link" ? "Open link" : "View PDF"}
                </button>
                <button
                  className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(f.id)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

export default function ManufacturerProfileForm() {
  const location = useLocation();
  const qc = useQueryClient();
  const { data: existing, isLoading } = useQuery({
    queryKey: ["manufacturer-profile"],
    queryFn: () => fetchManufacturerProfile(),
    retry: false,
  });

  // When arriving from the opportunity-cards panel, scroll to the operations
  // section (carried via navigation state).
  useEffect(() => {
    const state = location.state as { scrollTo?: string } | null;
    if (state?.scrollTo === "operations") {
      document.getElementById("operations")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.state]);

  const [form, setForm] = useState<ManufacturerProfileInput>({
    companyName: "",
    country: "",
    website: undefined,
    industryCategory: "",
    annualRevenue: undefined,
    annualRevenueCustom: undefined,
    yearsInBusiness: undefined,
    currentExportMarkets: undefined,
    currentGccMarkets: [],
    halalCert: undefined,
    sfdaStatus: undefined,
    frozenStorage: undefined,
    shelfLife: undefined,
    otherCerts: [],
    otherCertsCustom: undefined,
    labelLanguages: undefined,
    productAdaptability: undefined,
    brandApproach: undefined,
    leadTimes: undefined,
    targetExportMarket: undefined,
    salesChannels: [],
    channelStrategy: undefined,
    moq: undefined,
    exportContact: undefined,
    productionCapacity: undefined,
    contactFullName: "",
    contactTitle: "",
    contactEmail: "",
    contactPhone: undefined,
    anythingElse: undefined,
    exportContactDetails: undefined,
    contacts: undefined,
    productCategory: undefined,
    exportCount: undefined,
    knownFor: undefined,
    pictures: undefined,
    logistics: undefined,
    usp: undefined,
    branding: undefined,
    privateLabel: undefined,
    certs: [],
    catalogueCoverage: undefined,
    publicDescription: undefined,
  });
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    if (existing && !loaded) {
      setForm(existing);
      setLogoUrl(existing.logoUrl ?? null);
      setLoaded(true);
    }
  }, [existing, loaded]);

  // A brand-new manufacturer (no profile yet — GET 404) should land straight in edit mode.
  useEffect(() => {
    if (!isLoading && !existing && !editing) setEditing(true);
  }, [isLoading, existing, editing]);

  // After a failed save, scroll to the first highlighted field so the user lands
  // on the earliest missing/invalid input.
  useEffect(() => {
    if (Object.keys(fieldErrors).length === 0) return;
    const el = document.querySelector<HTMLElement>("[data-field-error]");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [fieldErrors]);

  const save = useMutation({
    mutationFn: () => upsertManufacturerProfile(form),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["manufacturer-profile"] });
      setForm(data);
      setLogoUrl(data.logoUrl ?? null);
      setEditing(false);
      setSavedMsg(true);
      setError(null);
      setFieldErrors({});
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) {
        setFieldErrors(e.fields);
        setError(null);
      } else {
        setFieldErrors({});
        setError(e instanceof Error ? e.message : "Failed to save.");
      }
    },
  });

  const set = <K extends keyof ManufacturerProfileInput>(key: K, val: ManufacturerProfileInput[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  // Profile logo (image) upload + removal.
  const logoUp = useMutation({
    mutationFn: (f: File) => uploadManufacturerLogo(f),
    onSuccess: (dto) => {
      setLogoUrl(dto.logoUrl ?? null);
      qc.invalidateQueries({ queryKey: ["manufacturer-profile"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Failed to upload logo."),
  });
  const logoDel = useMutation({
    mutationFn: () => deleteManufacturerLogo(),
    onSuccess: () => {
      setLogoUrl(null);
      qc.invalidateQueries({ queryKey: ["manufacturer-profile"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Failed to remove logo."),
  });

  const handleCancel = () => {
    if (existing) setForm(existing);
    setFieldErrors({});
    setError(null);
    setEditing(false);
  };

  if (isLoading && !loaded) return <p className="text-sm text-brand-muted">Loading…</p>;

  if (!editing) {
    return <ProfileReadView data={form} logoUrl={logoUrl} onEdit={() => setEditing(true)} />;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-brand-muted">Editing your company profile.</p>

      <Panel
        n="01"
        title="Company profile"
        subtitle="Basic information about your business. Fields marked * are required."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Company name" required value={form.companyName} onChange={(v) => set("companyName", v)} error={fieldErrors["companyName"]?.[0]} id="field-companyName" />
          <TextField label="Country" required value={form.country} onChange={(v) => set("country", v)} error={fieldErrors["country"]?.[0]} id="field-country" />
          <TextField
            label="Website"
            required
            value={form.website ?? ""}
            onChange={(v) => set("website", v || undefined)}
          />
          <TextField
            label="Industry / product category"
            required
            value={form.industryCategory}
            onChange={(v) => set("industryCategory", v)}
            error={fieldErrors["industryCategory"]?.[0]}
            id="field-industryCategory"
          />
          <SelectField
            label="Annual revenue"
            required
            value={form.annualRevenue}
            onChange={(v) => set("annualRevenue", (v || undefined) as ManufacturerProfileInput["annualRevenue"])}
            options={REVENUE_PROFILE_OPTIONS}
          />
          <TextField
            label="Years in business"
            required
            value={form.yearsInBusiness ?? ""}
            onChange={(v) => set("yearsInBusiness", v || undefined)}
          />
          <TextField
            label="How many export markets do you currently have?"
            required
            value={form.exportCount?.toString() ?? ""}
            onChange={(v) => set("exportCount", v ? Number(v) : undefined)}
            placeholder="Number of export markets"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>What is your company known for?</Label>
            <Textarea
              value={form.knownFor ?? ""}
              onChange={(e) => set("knownFor", e.target.value || undefined)}
              placeholder="For example: No. 2 in our country in our category; production plants in several countries; venture capital funded."
            />
            <p className="text-xs text-brand-muted">
              Share the strengths or achievements that help a potential partner understand your company.
            </p>
          </div>
        </div>
      </Panel>

      <Panel
        n="02"
        id="operations"
        title="Products and operations"
        subtitle="Your catalogue introduces your products. Tell us how you support a new market."
      >
        <CatalogueUpload files={existing?.files ?? []} />
        <CatalogueCoverage value={form.catalogueCoverage} onChange={(v) => set("catalogueCoverage", v)} />

        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label="Frozen / chilled storage required?"
            required
            value={form.frozenStorage}
            onChange={(v) => set("frozenStorage", (v || undefined) as ManufacturerProfileInput["frozenStorage"])}
            options={FROZEN_STORAGE_PROFILE_OPTIONS}
          />
          <TextField
            label="Label languages currently available"
            required
            value={form.labelLanguages ?? ""}
            onChange={(v) => set("labelLanguages", v || undefined)}
            placeholder="e.g. English, Arabic, French"
          />
        </div>

        <CheckboxGroup
          label="Valid certifications (select all that apply)"
          value={form.certs}
          onChange={(v) => set("certs", v)}
          options={CERT_PROFILE_OPTIONS}
        />
        {form.certs.includes("Other") && (
          <Field label="Other certifications" id="field-otherCertsCustom">
            <Input
              id="field-otherCertsCustom"
              value={form.otherCertsCustom ?? ""}
              onChange={(e) => set("otherCertsCustom", e.target.value || undefined)}
              placeholder="Please list any other certifications"
            />
          </Field>
        )}

        <SelectField
          label="Product adaptability"
          required
          value={form.productAdaptability}
          onChange={(v) =>
            set("productAdaptability", (v || undefined) as ManufacturerProfileInput["productAdaptability"])
          }
          options={ADAPTABILITY_PROFILE_OPTIONS}
        />
        <RadioGroup
          label="Branding & promotional approach"
          required
          value={form.branding}
          onChange={(v) => set("branding", v || undefined)}
          options={BRANDING_PROFILE_OPTIONS}
        />
        <RadioGroup
          label="Do you offer private label manufacturing services?"
          required
          value={form.privateLabel}
          onChange={(v) => set("privateLabel", v || undefined)}
          options={PRIVATE_LABEL_PROFILE_OPTIONS}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="What is your MOQ?"
            required
            value={form.moq ?? ""}
            onChange={(v) => set("moq", v || undefined)}
            placeholder="e.g. 500 cases, one pallet, or varies by product"
          />
          <SelectField
            label="Can you dedicate production capacity to a new export market?"
            required
            value={form.productionCapacity}
            onChange={(v) =>
              set("productionCapacity", (v || undefined) as ManufacturerProfileInput["productionCapacity"])
            }
            options={CAPACITY_PROFILE_OPTIONS}
          />
          <TextField
            label="What is your lead time?"
            required
            value={form.leadTimes ?? ""}
            onChange={(v) => set("leadTimes", v || undefined)}
            placeholder="e.g. 4–6 weeks from confirmed order"
          />
        </div>
      </Panel>

      <Panel
        n="03"
        title="Target market"
        subtitle="Your export ambitions and channel priorities."
      >
        <SelectField
          label="What is your target export market?"
          required
          value={form.targetExportMarket}
          onChange={(v) => set("targetExportMarket", v || undefined)}
          options={TARGET_EXPORT_MARKET_OPTIONS}
        />
        <CheckboxGroup
          label="Sales channels of interest (select all that apply)"
          value={form.salesChannels}
          onChange={(v) => set("salesChannels", v as ManufacturerProfileInput["salesChannels"])}
          options={SALES_CHANNEL_PROFILE_OPTIONS}
        />
        <div className="space-y-1.5">
          <Label>Channel strategy</Label>
          <Textarea
            value={form.channelStrategy ?? ""}
            onChange={(e) => set("channelStrategy", e.target.value || undefined)}
            placeholder="Describe your channel priorities and preferred approach to working with partners."
          />
        </div>
        <p className="rounded-lg border border-brand-line bg-brand-bg-alt px-3 py-2 text-xs text-brand-muted">
          Use an Opportunity Card for a specific country, partner search and set of proposed terms.
          Your company profile stays reusable across opportunities.
        </p>
      </Panel>

      <Panel
        n="04"
        title="Decision-maker contact"
        subtitle="Who we'll speak with about the next steps."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Full name" required value={form.contactFullName} onChange={(v) => set("contactFullName", v)} error={fieldErrors["contactFullName"]?.[0]} id="field-contactFullName" />
          <TextField label="Title / position" required value={form.contactTitle} onChange={(v) => set("contactTitle", v)} error={fieldErrors["contactTitle"]?.[0]} id="field-contactTitle" />
          <TextField label="Email address" required value={form.contactEmail} onChange={(v) => set("contactEmail", v)} error={fieldErrors["contactEmail"]?.[0]} id="field-contactEmail" />
          <TextField
            label="Phone number"
            required
            value={form.contactPhone ?? ""}
            onChange={(v) => set("contactPhone", v || undefined)}
          />
          <SelectField
            label="Do you have a dedicated export contact?"
            required
            value={form.exportContact === true ? "yes" : form.exportContact === false ? "no" : ""}
            onChange={(v) =>
              set(
                "exportContact",
                v === "yes" ? true : v === "no" ? false : undefined,
              )
            }
            options={[
              { value: "yes", label: "Yes, the person listed above" },
              { value: "yesOther", label: "Yes, a different person" },
              { value: "no", label: "No, not currently" },
            ]}
          />
          {form.exportContact === true && (
            <Field label="Export contact details" id="field-exportContactDetails">
              <Textarea
                id="field-exportContactDetails"
                value={form.exportContactDetails ?? ""}
                onChange={(e) => set("exportContactDetails", e.target.value || undefined)}
                placeholder="Name, email and phone of the dedicated export contact."
              />
            </Field>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>
            Anything else we should know?<span className="text-brand-teal"> *</span>
          </Label>
          <Textarea
            value={form.anythingElse ?? ""}
            onChange={(e) => set("anythingElse", e.target.value || undefined)}
            placeholder="Past export experience, ambitions, challenges or other useful context."
          />
        </div>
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
          <div className="space-y-2">
            <label className="inline-block cursor-pointer rounded-lg border border-brand-line px-3 py-1.5 text-xs font-medium text-brand-ink hover:bg-brand-bg-alt">
              {logoUp.isPending ? "Uploading…" : logoUrl ? "Replace logo" : "Upload logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                disabled={logoUp.isPending}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await logoUp.mutateAsync(f);
                  e.target.value = "";
                }}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                className="block text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                disabled={logoDel.isPending}
                onClick={() => logoDel.mutate()}
              >
                Remove logo
              </button>
            )}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Public description <span className="text-brand-teal">*</span></Label>
          <p className="text-xs text-brand-muted">
            A short, public blurb about your company shown on the marketplace and your profile page.
          </p>
          <Textarea
            value={form.publicDescription ?? ""}
            onChange={(e) => set("publicDescription", e.target.value || undefined)}
            placeholder="e.g. Family-owned German biscuit manufacturer exporting to 12 markets since 1998."
          />
        </div>
      </Panel>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {savedMsg && <p className="text-xs text-green-700">Profile saved.</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleCancel} disabled={save.isPending}>
          Cancel
        </Button>
        <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </div>
  );
}
