import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { COUNTRIES } from "../../lib/countries";
import { CatalogueReferencePicker } from "./opportunity/CatalogueReferencePicker";
import { TermsAttachments } from "./opportunity/TermsAttachments";
import { CARD_STATUS_OPTIONS, OPP_CHANNELS, PARTNER_TYPES, statusToLabel, type CardStatusLabel } from "./opportunityCardOptions";
import {
  fetchManufacturerProfile,
  uploadOpportunityCardAsset,
  addOpportunityCardAssetLink,
  deleteOpportunityCardAsset,
  createOpportunityCard,
  updateOpportunityCard,
  deleteOpportunityCard,
  type ManufacturerFileInfo,
  type OpportunityAsset,
  type OpportunityCardDto,
  type OpportunityRef,
} from "../../lib/api";

interface Props {
  initial?: OpportunityCardDto;
  /** Shown in the heading + button, e.g. "opportunity" or "sourcing need". */
  noun: string;
  onSaved: (card: OpportunityCardDto) => void;
  onCancel: () => void;
  /** Called after a successful delete (e.g. to return to the list). */
  onDeleted?: () => void;
  /** Navigate to the manufacturer profile's catalogue section (empty-state helper). */
  onGoToCatalogue?: () => void;
}

export default function OpportunityCardEditor({ initial, noun, onSaved, onCancel, onDeleted, onGoToCatalogue }: Props) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [territory, setTerritory] = useState(initial?.territory ?? "");
  const [partner, setPartner] = useState(initial?.partner ?? "");
  const [channels, setChannels] = useState<string[]>(initial?.channels ?? []);
  const [timing, setTiming] = useState(initial?.timing ?? "");
  const [status, setStatus] = useState<CardStatusLabel>(statusToLabel(initial?.status));
  const [objective, setObjective] = useState(initial?.objective ?? initial?.summary ?? "");
  const [moq, setMoq] = useState(initial?.moq ?? "");
  const [payment, setPayment] = useState(initial?.payment ?? "");
  const [delivery, setDelivery] = useState(initial?.delivery ?? "");
  const [rights, setRights] = useState(initial?.rights ?? "");
  const [validUntil, setValidUntil] = useState(initial?.validUntil ?? "");
  const [support, setSupport] = useState(initial?.support ?? "");
  // Catalogue references: selected profile file ids.
  const [selectedSources, setSelectedSources] = useState<string[]>(
    (initial?.sources ?? []).map((s) => s.id ?? "").filter(Boolean),
  );
  // Finalized price-list / terms attachments.
  const [assets, setAssets] = useState<OpportunityAsset[]>(
    (initial?.assets ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      kind: (a.kind as "pdf" | "link") ?? "pdf",
      url: a.url,
    })),
  );
  // Create-mode staging (server upload needs an existing card id).
  const [pendingPdf, setPendingPdf] = useState<File[]>([]);
  const [pendingLinks, setPendingLinks] = useState<{ url: string; name?: string }[]>([]);
  const [linkUrl, setLinkUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["manufacturer-profile"],
    queryFn: fetchManufacturerProfile,
    retry: false,
  });
  const profileFiles: ManufacturerFileInfo[] = profile?.files ?? [];

  const toggleChannel = (c: string) =>
    setChannels((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  const toggleSource = (id: string) =>
    setSelectedSources((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const attachPdfLive = async (file: File) => {
    if (!initial) return;
    setBusy(true);
    try {
      const up = await uploadOpportunityCardAsset(initial.id, file);
      setAssets((a) => [...a, { id: up.id, name: up.name, kind: "pdf", contentType: up.contentType, sizeBytes: up.sizeBytes }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to upload.");
    } finally {
      setBusy(false);
    }
  };
  const attachLinkLive = async () => {
    if (!initial || !linkUrl.trim()) return;
    setBusy(true);
    try {
      const up = await addOpportunityCardAssetLink(initial.id, linkUrl.trim());
      setAssets((a) => [...a, { id: up.id, name: up.name, kind: "link", url: up.url }]);
      setLinkUrl("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add link.");
    } finally {
      setBusy(false);
    }
  };
  const handlePickPdf = async (file: File) => {
    if (isEdit) await attachPdfLive(file);
    else setPendingPdf((p) => [...p, file]);
  };
  const handleAddLink = async () => {
    if (isEdit) {
      await attachLinkLive();
      return;
    }
    if (!linkUrl.trim()) return;
    try {
      new URL(linkUrl.trim());
      setPendingLinks((p) => [...p, { url: linkUrl.trim() }]);
      setLinkUrl("");
    } catch {
      setError("Enter a complete http:// or https:// link.");
    }
  };
  const removeAsset = async (idx: number) => {
    const a = assets[idx];
    if (a.id && isEdit) {
      try {
        await deleteOpportunityCardAsset(initial!.id, a.id);
      } catch {
        /* best-effort */
      }
    }
    setAssets((arr) => arr.filter((_, i) => i !== idx));
  };

  const buildSources = (): OpportunityRef[] =>
    profileFiles
      .filter((f) => selectedSources.includes(f.id))
      .map((f) => ({ id: f.id, name: f.originalName, kind: f.kind === "link" ? "link" : "pdf" }));

  const buildPayload = (sources: OpportunityRef[], assetList: OpportunityAsset[]) => ({
    title: title.trim(),
    territory: territory.trim() || undefined,
    partner: partner.trim() || undefined,
    channels,
    timing: timing.trim() || undefined,
    status,
    objective: objective.trim() || undefined,
    // Keep `summary` in sync with the objective so the buyer browse view shows it.
    summary: objective.trim() || undefined,
    moq: moq.trim() || undefined,
    payment: payment.trim() || undefined,
    delivery: delivery.trim() || undefined,
    rights: rights.trim() || undefined,
    validUntil: validUntil.trim() || undefined,
    support: support.trim() || undefined,
    sources,
    assets: assetList,
    attributes: {},
  });

  const submit = async () => {
    setError(null);
    if (!title.trim()) {
      setError("An opportunity title is required.");
      return;
    }
    setBusy(true);
    try {
      const sources = buildSources();
      if (isEdit) {
        const saved = await updateOpportunityCard(initial!.id, buildPayload(sources, assets));
        onSaved(saved);
        return;
      }
      // Create mode: stage attachments, upload them to the new card after creation.
      const created = await createOpportunityCard(buildPayload(sources, []));
      const finalAssets: OpportunityAsset[] = [];
      for (const f of pendingPdf) {
        const up = await uploadOpportunityCardAsset(created.id, f);
        finalAssets.push({ id: up.id, name: up.name, kind: "pdf", contentType: up.contentType, sizeBytes: up.sizeBytes });
      }
      for (const l of pendingLinks) {
        const up = await addOpportunityCardAssetLink(created.id, l.url);
        finalAssets.push({ id: up.id, name: up.name, kind: "link", url: up.url });
      }
      const saved = finalAssets.length
        ? await updateOpportunityCard(created.id, buildPayload(sources, finalAssets))
        : created;
      onSaved(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save.");
      setBusy(false);
    }
  };

  /** Prefill the card from the manufacturer's saved profile + attach every catalogue file. */
  const importFromProfile = () => {
    if (profile) {
      setTitle((t) => t.trim() || profile.companyName || "");
      setTerritory((t) => t.trim() || profile.country || "");
      setObjective((o) => o.trim() || profile.publicDescription || profile.companyInfo || "");
      setSelectedSources(profileFiles.map((f) => f.id));
    }
  };

  const deleteCard = useMutation({
    mutationFn: () => (initial ? deleteOpportunityCard(initial.id) : Promise.resolve()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-opportunity-cards"] });
      onDeleted?.();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Failed to delete."),
  });

  const selectCls =
    "flex h-10 w-full rounded-xl border border-brand-line bg-white px-3 text-sm text-brand-ink outline-none focus:border-brand-teal";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="oc-title">Opportunity title <span className="text-brand-teal">*</span></Label>
          <Input
            id="oc-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Saudi Arabia retail distribution"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="oc-territory">Target country / territory <span className="text-brand-teal">*</span></Label>
          <select id="oc-territory" value={territory} onChange={(e) => setTerritory(e.target.value)} className={selectCls}>
            <option value="">Select a country or territory</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="oc-partner">Partner type <span className="text-brand-teal">*</span></Label>
          <select id="oc-partner" value={partner} onChange={(e) => setPartner(e.target.value)} className={selectCls}>
            <option value="">Select a partner type</option>
            {PARTNER_TYPES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Target sales channels</Label>
          <p className="text-xs text-brand-muted">Select all that apply.</p>
          <div className="flex flex-wrap gap-2">
            {OPP_CHANNELS.map((c) => (
              <label
                key={c}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-line px-2.5 py-1.5 text-xs text-brand-ink"
              >
                <input
                  type="checkbox"
                  checked={channels.includes(c)}
                  onChange={() => toggleChannel(c)}
                  className="accent-brand-teal"
                />
                {c}
              </label>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="oc-timing">Target launch / timing</Label>
          <Input
            id="oc-timing"
            value={timing}
            onChange={(e) => setTiming(e.target.value)}
            placeholder="e.g. Within six months"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="oc-objective">Commercial objective</Label>
          <Textarea
            id="oc-objective"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="e.g. Find a distributor to launch our brand in modern retail."
          />
        </div>
      </div>

      <CatalogueReferencePicker files={profileFiles} selected={selectedSources} onToggle={toggleSource} onGoToCatalogue={onGoToCatalogue} />

      <div className="space-y-4 rounded-2xl border border-brand-line bg-brand-bg-alt/40 p-4">
        <div>
          <p className="text-sm font-semibold text-brand-ink">Proposed commercial terms</p>
          <p className="text-xs text-brand-muted">
            These terms apply to this opportunity. They do not replace the company's general operating information.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="oc-moq">Initial order / MOQ</Label>
            <Input id="oc-moq" value={moq} onChange={(e) => setMoq(e.target.value)} placeholder="Quantity and unit; e.g. a 400-case trial" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oc-payment">Payment terms</Label>
            <Input id="oc-payment" value={payment} onChange={(e) => setPayment(e.target.value)} placeholder="e.g. Advance payment; open to discussion" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oc-delivery">Delivery terms / dispatch location</Label>
            <Input id="oc-delivery" value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder="e.g. FCA Kyiv; final terms to be agreed" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oc-rights">Distribution rights / exclusivity</Label>
            <Input id="oc-rights" value={rights} onChange={(e) => setRights(e.target.value)} placeholder="e.g. Non-exclusive initially" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oc-valid">Proposed terms valid until</Label>
            <Input id="oc-valid" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oc-support">Marketing / launch support</Label>
            <Input id="oc-support" value={support} onChange={(e) => setSupport(e.target.value)} placeholder="Support proposed for this opportunity" />
          </div>
        </div>

        <div className="space-y-2 border-t border-brand-line pt-4">
          <TermsAttachments
            isEdit={isEdit}
            busy={busy}
            assets={assets}
            pendingPdf={pendingPdf}
            pendingLinks={pendingLinks}
            linkUrl={linkUrl}
            onLinkUrlChange={setLinkUrl}
            onPickPdf={handlePickPdf}
            onAddLink={handleAddLink}
            onRemoveAsset={removeAsset}
            onRemovePendingPdf={(i) => setPendingPdf((p) => p.filter((_, j) => j !== i))}
            onRemovePendingLink={(i) => setPendingLinks((p) => p.filter((_, j) => j !== i))}
          />
        </div>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="space-y-3 rounded-2xl border border-brand-line bg-brand-bg-alt/40 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="oc-status">Card status</Label>
            <p className="text-xs text-brand-muted">
              Draft saves privately · Internal review sends it to the administrator · Publish makes it
              visible to buyers · Pause hides it.
            </p>
            <select
              id="oc-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CardStatusLabel)}
              className={selectCls}
            >
              {CARD_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          {!isEdit && (
            <Button type="button" variant="outline" size="sm" onClick={importFromProfile}>
              Import from my profile
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : `Save ${noun}`}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        {isEdit && (
          <div className="ml-auto">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-brand-muted">Delete this card?</span>
                <Button variant="destructive" size="sm" disabled={deleteCard.isPending} onClick={() => deleteCard.mutate()}>
                  {deleteCard.isPending ? "Deleting…" : "Confirm"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
