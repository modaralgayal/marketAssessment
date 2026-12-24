import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from "react";
import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";
import { type SubmissionInput, YES_NO_UNSURE_OPTIONS, OTHER_CERT_OPTIONS, GCC_MARKET_OPTIONS, SALES_CHANNEL_OPTIONS, FROZEN_STORAGE_OPTIONS, SHELF_LIFE_OPTIONS, BRAND_APPROACH_OPTIONS, TARGET_POTENTIAL_OPTIONS, CAPACITY_OPTIONS, SFDA_OPTIONS, ADAPTABILITY_OPTIONS, FILE_CONSTRAINTS } from "@mea/shared";
import { Section, Field, FieldControl, TextInput, TextArea, SelectField, MultiSelectDropdown } from "./fields";
import type { FormMode } from "./Chrome";
import { COUNTRY_OPTIONS, REVENUE_OPTIONS_CAPPED, YES_NO, tabClass } from "./formShared";

type FormMethods = {
  register: UseFormRegister<SubmissionInput>;
  control: Control<SubmissionInput>;
  errors: FieldErrors<SubmissionInput>;
};

type ProductsProps = {
  files: File[];
  fileError: string | null;
  setFileError: Dispatch<SetStateAction<string | null>>;
  catalogueMode: "file" | "link";
  linkUrl: string;
  setLinkUrl: Dispatch<SetStateAction<string>>;
  otherCerts: SubmissionInput["otherCerts"];
  mode: FormMode;
  switchCatalogueMode: (mode: "file" | "link") => void;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  setBlockReasons: Dispatch<SetStateAction<string[]>>;
};

type TargetProps = {
  gccCurrentlyActive: SubmissionInput["gccCurrentlyActive"];
  targetMarketPotential: SubmissionInput["targetMarketPotential"];
};

type SubmitProps = {
  consent: boolean;
  consentRef: RefObject<HTMLLabelElement>;
  consentError: boolean;
  setConsent: Dispatch<SetStateAction<boolean>>;
  setConsentError: Dispatch<SetStateAction<boolean>>;
  setBlockReasons: Dispatch<SetStateAction<string[]>>;
  submitError: string | null;
  submitting: boolean;
  blockReasons: string[];
  mode: FormMode;
  standalone: boolean;
};

export function CompanyProfileSection(props: FormMethods) {
  const { register, control, errors } = props;
  return (
    <>
          {/* ── 1. Company Profile ── */}
          <Section num={1} title="Company Profile" sub="Basic information about your business">
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field label="Company Name" required error={errors.companyName?.message}>
                <TextInput name="companyName" register={register} placeholder="Legal company name" />
              </Field>
              <Field label="Country" required error={errors.country?.message}>
                <SelectField
                  name="country"
                  control={control}
                  options={COUNTRY_OPTIONS}
                  placeholder="Select your country"
                  searchable
                />
              </Field>
            </div>
            <Field label="Website" required error={errors.website?.message}>
              <TextInput name="website" register={register} placeholder="www.yourcompany.com" />
            </Field>
            <Field
              label="Industry / Product Category"
              required
              note="e.g. Dairy, Beverages, Bakery, Confectionery"
              error={errors.industryCategory?.message}
            >
              <TextInput name="industryCategory" register={register} placeholder="Describe your category" />
            </Field>
            <Field label="Annual Revenue" required error={errors.annualRevenue?.message}>
              <SelectField
                name="annualRevenue"
                control={control}
                options={REVENUE_OPTIONS_CAPPED}
                placeholder="Select a range"
              />
            </Field>
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field label="Years in Business" required error={errors.yearsInBusiness?.message}>
                <TextInput name="yearsInBusiness" register={register} placeholder="e.g. 12 years" />
              </Field>
              <Field label="Current Export Markets" required error={errors.currentExportMarkets?.message}>
                <TextInput
                  name="currentExportMarkets"
                  register={register}
                  placeholder="e.g. Sweden, Germany, Poland"
                />
              </Field>
            </div>
          </Section>
    </>
  );
}

export function ProductsOperationsSection(props: FormMethods & ProductsProps) {
  const { register, control, errors } = props;
  const files = props.files;
  const fileError = props.fileError;
  const setFileError = props.setFileError;
  const catalogueMode = props.catalogueMode;
  const linkUrl = props.linkUrl;
  const setLinkUrl = props.setLinkUrl;
  const setBlockReasons = props.setBlockReasons;
  const otherCerts = props.otherCerts;
  const mode = props.mode;
  const switchCatalogueMode = props.switchCatalogueMode;
  const onFileChange = props.onFileChange;
  return (
    <>
          {/* ── 2. Products and Operations ── */}
          <Section num={2} title="Products and Operations" sub="What you're bringing to market">
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field
                label="Shelf Life"
                required
                note="Typical shelf life of most products"
                error={errors.shelfLife?.message}
              >
                <SelectField
                  name="shelfLife"
                  control={control}
                  options={SHELF_LIFE_OPTIONS}
                  placeholder="Select shelf life"
                />
              </Field>
              <Field
                label="Frozen Storage Required?"
                required
                note="Needed for frozen / chilled products"
                error={errors.frozenStorage?.message}
              >
                <SelectField
                  name="frozenStorage"
                  control={control}
                  options={FROZEN_STORAGE_OPTIONS}
                  placeholder="Select"
                />
              </Field>
            </div>
            <Field
              label="Halal Certification"
              required
              note="Required for GCC market entry"
              error={errors.halalCert?.message}
            >
              <SelectField
                name="halalCert"
                control={control}
                options={YES_NO_UNSURE_OPTIONS}
                placeholder="Select"
              />
            </Field>
            <Field
              label="SFDA or ADAFSA Product Registration"
              required
              note="SFDA = Saudi · ADAFSA = Abu Dhabi"
              error={errors.sfdaStatus?.message}
            >
              <SelectField
                name="sfdaStatus"
                control={control}
                options={SFDA_OPTIONS}
                placeholder="Select"
              />
            </Field>
            <Field label="Valid Certifications" note="Select all that apply">
              <MultiSelectDropdown
                name="otherCerts"
                control={control}
                options={OTHER_CERT_OPTIONS}
                placeholder="Select certifications"
              />
            </Field>
            {otherCerts?.includes("CUSTOM") && (
              <Field label="Please specify other certification(s)" error={errors.otherCertsCustom?.message}>
                <TextInput
                  name="otherCertsCustom"
                  register={register}
                  placeholder="e.g. Rainforest Alliance, Fair Trade, NSF…"
                />
              </Field>
            )}
            <Field
              label="Label Languages Currently Available"
              required
              note="Languages on your current labels"
              error={errors.labelLanguages?.message}
            >
              <TextInput name="labelLanguages" register={register} placeholder="e.g. English, Finnish" />
            </Field>
            <Field
              label="Product Adaptability"
              required
              note="Open to adapting specs / labels / packaging?"
              error={errors.productAdaptability?.message}
            >
              <SelectField
                name="productAdaptability"
                control={control}
                options={ADAPTABILITY_OPTIONS}
                placeholder="Select"
              />
            </Field>
            <Field
              label="Branding & Promotional Approach"
              required
              note="Your branding approach in new markets"
              error={errors.brandApproach?.message}
            >
              <SelectField
                name="brandApproach"
                control={control}
                options={BRAND_APPROACH_OPTIONS}
                placeholder="Select"
              />
            </Field>
            <Field label="Lead Times" required note="Order to delivery" error={errors.leadTimes?.message}>
              <TextInput name="leadTimes" register={register} placeholder="e.g. 3–4 weeks" />
            </Field>

            {/* Catalogue — document OR link */}
            <Field
              label="Export Catalogue / Price List"
              required
              note={
                mode === "onboarding"
                  ? "Upload your catalogue or paste a link so we can complete your profile."
                  : "Upload your catalogue or paste a link — we can't fully assess without it."
              }
              error={fileError ?? undefined}
            >
              <div className="rounded-md border border-brand-line bg-brand-bg-alt p-3">
                <div className="mb-3 flex gap-2">
                  <button type="button" onClick={() => switchCatalogueMode("file")} className={tabClass(catalogueMode === "file")}>
                    Upload a file
                  </button>
                  <button type="button" onClick={() => switchCatalogueMode("link")} className={tabClass(catalogueMode === "link")}>
                    Paste a link
                  </button>
                </div>
                {catalogueMode === "file" ? (
                  <>
                    <FieldControl
                      type="file"
                      multiple
                      accept={FILE_CONSTRAINTS.allowedExtensions.join(",")}
                      onChange={onFileChange}
                      className="block w-full text-[12.5px] text-brand-ink file:mr-3 file:rounded file:border-0 file:bg-brand-teal file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-teal-dark"
                    />
                    {files.length > 0 && (
                      <ul className="mt-2 text-[12px] text-brand-muted">
                        {files.map((f) => (
                          <li key={f.name}>
                            • {f.name} ({(f.size / 1024 / 1024).toFixed(2)} MB)
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <FieldControl
                    type="url"
                    value={linkUrl}
                    onChange={(e) => {
                      setLinkUrl(e.target.value);
                      setFileError(null);
                      setBlockReasons([]);
                    }}
                    placeholder="https://…"
                    className="block w-full rounded border border-brand-line bg-white px-3 py-2 text-[13px] text-brand-ink outline-none focus:border-brand-teal"
                  />
                )}
              </div>
            </Field>
          </Section>
    </>
  );
}

export function TargetMarketSection(props: FormMethods & TargetProps) {
  const { register, control, errors } = props;
  const gccCurrentlyActive = props.gccCurrentlyActive;
  const targetMarketPotential = props.targetMarketPotential;
  return (
    <>
          {/* ── 3. Target Market ── */}
          <Section num={3} title="Target Market" sub="Your GCC presence and market priorities">
            <Field
              label="Currently Active in Any GCC Market?"
              required
              error={errors.gccCurrentlyActive?.message}
            >
              <SelectField name="gccCurrentlyActive" control={control} options={YES_NO} placeholder="Select" />
            </Field>
            {gccCurrentlyActive === true && (
              <>
                <Field label="Which GCC Markets Are You Active In?">
                  <MultiSelectDropdown
                    name="currentGccMarkets"
                    control={control}
                    options={GCC_MARKET_OPTIONS}
                    placeholder="Select markets"
                  />
                </Field>
                <Field
                  label="Describe Your Current GCC Situation"
                  error={errors.gccSituation?.message}
                >
                  <TextArea
                    name="gccSituation"
                    register={register}
                    rows={3}
                    placeholder="e.g. what's working, what isn't, where's the upside"
                  />
                </Field>
              </>
            )}
            {gccCurrentlyActive === false && (
              <Field
                label="Which Market Shows the Greatest Potential?"
                required
                error={errors.targetMarketPotential?.message}
              >
                <SelectField
                  name="targetMarketPotential"
                  control={control}
                  options={TARGET_POTENTIAL_OPTIONS}
                  placeholder="Select a market"
                />
              </Field>
            )}
            {targetMarketPotential === "OTHER" && (
              <Field label="If Other, Please Specify" error={errors.targetMarketPotentialOther?.message}>
                <TextInput name="targetMarketPotentialOther" register={register} placeholder="e.g. Kuwait, Qatar" />
              </Field>
            )}
            <Field label="Sales Channels of Interest" note="Select all that apply">
              <MultiSelectDropdown
                name="salesChannels"
                control={control}
                options={SALES_CHANNEL_OPTIONS}
                placeholder="Select channels"
              />
            </Field>
            <Field label="Channel Strategy" note="Priorities and approach">
              <TextArea
                name="channelStrategy"
                register={register}
                rows={3}
                placeholder="e.g. Which channels matter most, and why?"
              />
            </Field>
          </Section>
    </>
  );
}

export function OperationalReadinessSection(props: FormMethods) {
  const { register, control, errors } = props;
  return (
    <>
          {/* ── 4. Operational Readiness ── */}
          <Section num={4} title="Operational Readiness" sub="Your capacity to serve a new market">
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field label="Minimum Order Quantity (MOQ)" required note="For a first export order" error={errors.moq?.message}>
                <TextInput name="moq" register={register} placeholder="e.g. 1 pallet" />
              </Field>
              <Field
                label="Dedicated Export Contact?"
                required
                note="An export manager or point of contact"
                error={errors.exportContact?.message}
              >
                <SelectField name="exportContact" control={control} options={YES_NO} placeholder="Select" />
              </Field>
            </div>
            <Field
              label="Can You Dedicate Production Capacity to a New Export Market?"
              required
              error={errors.productionCapacity?.message}
            >
              <SelectField
                name="productionCapacity"
                control={control}
                options={CAPACITY_OPTIONS}
                placeholder="Select"
              />
            </Field>
          </Section>
    </>
  );
}

export function DecisionMakerSection(props: FormMethods) {
  const { register, errors } = props;
  return (
    <>
          {/* ── 5. Decision-Maker Contact ── */}
          <Section num={5} title="Decision-Maker Contact" sub="Who we'll be speaking with">
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field label="Full Name" required error={errors.contactFullName?.message}>
                <TextInput name="contactFullName" register={register} placeholder="First and last name" />
              </Field>
              <Field label="Title / Position" required error={errors.contactTitle?.message}>
                <TextInput name="contactTitle" register={register} placeholder="e.g. Export Director" />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
              <Field label="Email Address" required error={errors.contactEmail?.message}>
                <TextInput name="contactEmail" register={register} type="email" placeholder="your@company.com" />
              </Field>
              <Field label="Phone Number" required error={errors.contactPhone?.message}>
                <TextInput name="contactPhone" register={register} type="tel" placeholder="+358 XX XXX XXXX" />
              </Field>
            </div>
            <Field
              label="Anything Else?"
              required
              note="Any context that helps — past exports, GCC ambitions, challenges. More detail means a sharper assessment."
              error={errors.anythingElse?.message}
            >
              <TextArea
                name="anythingElse"
                register={register}
                rows={4}
                placeholder="Anything else that helps us understand your products or ambitions."
              />
            </Field>
          </Section>
    </>
  );
}


export function SubmitSection(props: SubmitProps) {
  const { consent, consentRef, consentError, setConsent, setConsentError, setBlockReasons, submitError, submitting, blockReasons, mode, standalone } = props;
  return (
    <>
          {/* Submit */}
          <section className="rounded-xl border border-brand-line bg-white p-5 shadow-sm sm:p-6">
            {blockReasons.length > 0 && (
              <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                <strong>Please complete the following before submitting:</strong>
                <ul className="mt-1 list-disc pl-5">
                  {blockReasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
            {submitError && <p className="mb-3 text-sm text-red-600">{submitError}</p>}

            <label
              ref={consentRef}
              className={`mt-1 flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-3 ${
                consentError ? "border-red-300 bg-red-50/40" : "border-brand-line bg-white"
              }`}
            >
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked) {
                    setConsentError(false);
                    setBlockReasons([]);
                  }
                }}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-brand-teal"
              />
              <span className="text-[12px] leading-snug text-brand-muted">
                I have read and agree to the{" "}
                <a
                  href={standalone ? `${window.location.origin}/privacy` : "/privacy"}
                  className="text-brand-teal underline"
                  target={standalone ? "_blank" : undefined}
                  rel="noopener noreferrer"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            {consentError && (
              <p
                data-error="true"
                className="mt-2 inline-flex w-fit items-center gap-1 rounded bg-red-50 px-2 py-1 text-[11.5px] font-medium text-red-600 ring-1 ring-inset ring-red-200"
              >
                Please tick the consent box to submit your assessment.
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 rounded-full bg-brand-teal px-6 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-brand-teal-dark hover:shadow-md hover:-translate-y-px active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal/40 focus-visible:ring-offset-2 disabled:opacity-50"
            >
              {submitting ? "Submitting…" : mode === "onboarding" ? "Complete Onboarding" : "Submit Assessment"}
            </button>
            <p className="mt-3 text-[11.5px] italic text-brand-muted">
              {mode === "onboarding"
                ? "Your profile will be saved to our system."
                : "We'll review your submission and respond within 5 business days."}
            </p>
          </section>
    </>
  );
}
