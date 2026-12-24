import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { clearDraft, loadDraft, saveDraft } from "./draft";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  submissionSchema,
  type SubmissionInput,
  FILE_CONSTRAINTS,
} from "@mea/shared";
import { submitAssessment, validateInvite } from "../../lib/api";
import { CoverHeader, SuccessScreen, type FormMode } from "./Chrome";
import {
  CompanyProfileSection,
  ProductsOperationsSection,
  TargetMarketSection,
  OperationalReadinessSection,
  DecisionMakerSection,
  SubmitSection,
} from "./FormSections";

const FIELD_LABELS: Record<string, string> = {
  companyName: "Company name",
  country: "Country",
  website: "Website",
  industryCategory: "Industry / product category",
  annualRevenue: "Annual revenue",
  yearsInBusiness: "Years in business",
  currentExportMarkets: "Current export markets",
  halalCert: "Halal certification",
  sfdaStatus: "SFDA / ADAFSA registration",
  frozenStorage: "Frozen storage",
  shelfLife: "Shelf life",
  otherCerts: "Certifications",
  otherCertsCustom: "Certification (specify)",
  labelLanguages: "Label languages",
  productAdaptability: "Product adaptability",
  brandApproach: "Branding & promotional approach",
  leadTimes: "Lead times",
  gccCurrentlyActive: "GCC market activity",
  currentGccMarkets: "Current GCC markets",
  gccSituation: "Current GCC situation",
  targetMarketPotential: "Target market potential",
  targetMarketPotentialOther: "Target market (specify)",
  salesChannels: "Sales channels",
  channelStrategy: "Channel strategy",
  moq: "Minimum order quantity",
  exportContact: "Dedicated export contact",
  productionCapacity: "Production capacity",
  contactFullName: "Full name",
  contactTitle: "Title / position",
  contactEmail: "Email address",
  contactPhone: "Phone number",
  anythingElse: "Additional information",
};

// Pull the field names that failed validation out of RHF's error map.
const missingFromErrors = (errs: FieldErrors<SubmissionInput>): string[] => {
  const flat = errs as Record<string, { message?: string } | undefined>;
  const out: string[] = [];
  for (const key of Object.keys(flat)) {
    if (flat[key]?.message) out.push(FIELD_LABELS[key] ?? key);
  }
  return out;
};

function isBlankDraft(values: Record<string, unknown>, consent: boolean, linkUrl: string): boolean {
  if (consent || linkUrl.trim() !== "") return false;
  return Object.values(values).every(
    (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0),
  );
}

const defaultFormValues = {
  otherCerts: [],
  salesChannels: [],
  currentGccMarkets: [],
  gccCurrentlyActive: undefined,
} as unknown as SubmissionInput;

export default function FormPage({ standalone = false }: { standalone?: boolean }) {
  const {
    register,
    control,
    watch,
    getValues,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<SubmissionInput>({
    resolver: zodResolver(submissionSchema) as unknown as Resolver<SubmissionInput>,
    shouldFocusError: false,
    defaultValues: defaultFormValues,
  });

  const [params] = useSearchParams();
  const inviteToken = params.get("invite") ?? "";
  // Invite gate: one validation per token, cached by the query client.
  const inviteQuery = useQuery({
    queryKey: ["invite-validation", inviteToken],
    queryFn: () => validateInvite(inviteToken),
    enabled: !!inviteToken,
    retry: false,
    staleTime: Infinity,
  });
  const gate: "loading" | "open" | "denied" = !inviteToken
    ? "denied"
    : inviteQuery.isPending
      ? "loading"
      : inviteQuery.data?.valid
        ? "open"
        : "denied";
  const mode: FormMode =
    inviteQuery.data?.valid && inviteQuery.data.purpose === "ONBOARDING" ? "onboarding" : "assessment";

  const consentRef = useRef<HTMLLabelElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [blockReasons, setBlockReasons] = useState<string[]>([]);
  const [catalogueMode, setCatalogueMode] = useState<"file" | "link">("file");
  const [linkUrl, setLinkUrl] = useState("");
  const [draftRestoredAt, setDraftRestoredAt] = useState<string | null>(null);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);

  // Restore an unsent draft once per invite. Runs before the user can edit,
  // so the restored values are never overwritten by the defaults.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || !inviteToken) return;
    restoredRef.current = true;
    const draft = loadDraft(inviteToken);
    if (!draft) return;
    reset({ ...defaultFormValues, ...(draft.values as Partial<SubmissionInput>) });
    setConsent(draft.consent);
    setCatalogueMode(draft.catalogueMode);
    setLinkUrl(draft.linkUrl);
    setDraftRestoredAt(draft.savedAt || new Date().toISOString());
  }, [inviteToken, reset]);

  // Persist text answers whenever a field or a side control changes. Runs after
  // the restore effect above, so it never saves over a draft before it is loaded.
  // Files are intentionally excluded.
  useEffect(() => {
    const save = () => {
      const values = getValues() as Record<string, unknown>;
      // A pristine form has nothing worth restoring, so keep storage clean.
      if (isBlankDraft(values, consent, linkUrl)) {
        clearDraft(inviteToken);
        return;
      }
      const savedAt = saveDraft(inviteToken, { values, consent, catalogueMode, linkUrl });
      if (savedAt) {
        // Store only HH:MM and bail out when unchanged, so typing does not re-render the form.
        const hhmm = new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        setLastSavedLabel((prev) => (prev === hhmm ? prev : hhmm));
      }
    };
    const sub = watch(save);
    save();
    return () => sub.unsubscribe();
  }, [watch, getValues, inviteToken, consent, catalogueMode, linkUrl]);

  const discardDraft = () => {
    clearDraft(inviteToken);
    // RHF leaves DOM inputs alone when a reset value is undefined, so blank
    // every current answer explicitly.
    const blanked = Object.fromEntries(
      Object.entries(getValues()).map(([k, v]) => [k, Array.isArray(v) ? [] : typeof v === "string" ? "" : undefined]),
    );
    reset({ ...blanked, ...defaultFormValues } as SubmissionInput);
    setConsent(false);
    setCatalogueMode("file");
    setLinkUrl("");
    setDraftRestoredAt(null);
  };

  /**
   * Scrolls to the uppermost field that failed validation and, if it contains a
   * focusable control, focuses it. Runs after React re-renders the error text.
   */
  const scrollToFirstError = () => {
    requestAnimationFrame(() => {
      const errs = Array.from(document.querySelectorAll<HTMLElement>('[data-error="true"]'));
      if (errs.length === 0) return;
      errs.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const top = errs[0];
      if (!top) return;
      top.scrollIntoView({ behavior: "smooth", block: "center" });
      top.parentElement
        ?.querySelector<HTMLElement>("input, textarea, button")
        ?.focus({ preventScroll: true });
    });
  };

  /**
   * Runs when React Hook Form validation fails. RHF only blocks `onSubmit` when
   * a registered field is invalid, so the file/link and consent checks (which
   * live outside RHF) must run HERE too.
   */
  const onInvalid = (errs: FieldErrors<SubmissionInput>) => {
    const reasons: string[] = [...missingFromErrors(errs)];
    if (files.length === 0 && !linkUrl.trim()) {
      setFileError("Attach a catalogue file or provide a link.");
      reasons.push("Attach your export catalogue / price list or provide a link");
    }
    if (!consent) {
      setConsentError(true);
      reasons.push("Accept the Privacy Policy (AI processing consent)");
    }
    setBlockReasons(reasons);
    scrollToFirstError();
  };

  const formProps = { register, control, errors };
  const gccCurrentlyActive = watch("gccCurrentlyActive");
  const otherCerts = watch("otherCerts");
  const targetMarketPotential = watch("targetMarketPotential");

  const switchCatalogueMode = (m: "file" | "link") => {
    setCatalogueMode(m);
    if (m === "file") setLinkUrl("");
    else setFiles([]);
    setFileError(null);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    setFileError(null);
    if (picked.length > FILE_CONSTRAINTS.maxFiles) {
      setFileError(`Please attach at most ${FILE_CONSTRAINTS.maxFiles} files.`);
      return;
    }
    const tooBig = picked.find((f) => f.size > FILE_CONSTRAINTS.maxBytes);
    if (tooBig) {
      setFileError(`"${tooBig.name}" exceeds the 100 MB limit.`);
      return;
    }
    setFiles(picked);
    setBlockReasons([]);
  };

  const onSubmit = async (data: SubmissionInput) => {
    setSubmitError(null);
    const reasons: string[] = [];
    const link = catalogueMode === "link" ? linkUrl.trim() : "";
    if (files.length === 0 && !link) {
      setFileError("Attach a catalogue file or provide a link.");
      reasons.push("Attach your export catalogue / price list or provide a link");
    }
    if (!consent) {
      setConsentError(true);
      reasons.push("Accept the Privacy Policy (AI processing consent)");
    }
    if (reasons.length > 0) {
      setBlockReasons(reasons);
      scrollToFirstError();
      return;
    }
    setBlockReasons([]);
    setSubmitting(true);
    try {
      // One public endpoint handles both: the server routes onboarding invites
      // to the Potential Customers bucket and assessment invites to Submissions.
      await submitAssessment({ ...data, catalogueLink: link || undefined }, files, inviteToken);
      clearDraft(inviteToken);
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done)
    return (
      <>
        <SuccessScreen mode={mode} />
      </>
    );

  if (gate === "loading")
    return (
      <>
        <div className="p-16 text-center text-sm text-brand-muted">Checking your invite…</div>
      </>
    );

  if (gate === "denied") return <InviteDenied standalone={standalone} />;

  return (
    <>
      <div className="w-full bg-brand-bg-alt">
        <CoverHeader mode={mode} />

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-6 px-8 py-8 pb-16 sm:px-16">
          {draftRestoredAt && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line bg-white px-4 py-3 text-sm text-brand-ink">
              <span>We restored your unsent answers from this browser. Re-attach your catalogue file before submitting.</span>
              <button type="button" onClick={discardDraft} className="text-xs font-semibold text-brand-teal underline">
                Discard draft
              </button>
            </div>
          )}
          {lastSavedLabel && (
            <p aria-live="polite" className="text-right text-xs text-brand-ink/60">
              Draft saved {lastSavedLabel}
            </p>
          )}
          <CompanyProfileSection {...formProps} />

          <ProductsOperationsSection {...formProps} setBlockReasons={setBlockReasons} files={files} fileError={fileError} setFileError={setFileError} catalogueMode={catalogueMode} linkUrl={linkUrl} setLinkUrl={setLinkUrl} otherCerts={otherCerts} mode={mode} switchCatalogueMode={switchCatalogueMode} onFileChange={onFileChange} />

          <TargetMarketSection {...formProps} gccCurrentlyActive={gccCurrentlyActive} targetMarketPotential={targetMarketPotential} />

          <OperationalReadinessSection {...formProps} />

          <DecisionMakerSection {...formProps} />

          <SubmitSection consent={consent} consentRef={consentRef} consentError={consentError} setConsent={setConsent} setConsentError={setConsentError} setBlockReasons={setBlockReasons} submitError={submitError} submitting={submitting} blockReasons={blockReasons} mode={mode} standalone={standalone} />
        </form>
      </div>
    </>
  );
}

/** Shown when /assessment is reached without a valid, unused invite token. */
function InviteDenied({ standalone = false }: { standalone?: boolean }) {
  return (
    <>
      <div className="mx-auto max-w-[640px] px-6 py-24 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-bg-alt text-xl text-brand-teal">
          🔒
        </div>
        <h1 className="text-2xl font-bold text-brand-ink">This assessment is invite-only</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-brand-muted">
          The market-entry assessment is available by invitation. Request a report and we'll
          send you a private link to access the form.
        </p>
        {!standalone && (
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/request-report"
              className="rounded-full bg-brand-teal px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-dark"
            >
              Request a Report
            </Link>
            <Link
              to="/"
              className="rounded-full border border-brand-line px-6 py-3 text-sm font-bold text-brand-ink transition hover:border-brand-teal hover:text-brand-teal"
            >
              Back to home
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
