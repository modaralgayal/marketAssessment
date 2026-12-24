import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import type { OpportunityAsset } from "../../../lib/api";

interface TermsAttachmentsProps {
  /** Edit mode uploads immediately; create mode stages items until the card is saved. */
  isEdit: boolean;
  busy: boolean;
  /** Saved attachments on the card. */
  assets: OpportunityAsset[];
  /** Create-mode staged PDFs and links. */
  pendingPdf: File[];
  pendingLinks: { url: string; name?: string }[];
  linkUrl: string;
  onLinkUrlChange: (value: string) => void;
  onPickPdf: (file: File) => Promise<void>;
  onAddLink: () => Promise<void>;
  onRemoveAsset: (index: number) => void;
  onRemovePendingPdf: (index: number) => void;
  onRemovePendingLink: (index: number) => void;
}

/** Opportunity-specific price list / terms: PDF upload or link, with saved and staged items. */
export function TermsAttachments({
  isEdit,
  busy,
  assets,
  pendingPdf,
  pendingLinks,
  linkUrl,
  onLinkUrlChange,
  onPickPdf,
  onAddLink,
  onRemoveAsset,
  onRemovePendingPdf,
  onRemovePendingLink,
}: TermsAttachmentsProps) {
  return (
    <>
      <Label>
        Opportunity-specific price list / terms <span className="text-[11px] font-normal text-brand-muted">(PDF or link)</span>
      </Label>
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-lg border border-brand-line bg-white px-3 py-1.5 text-xs font-medium text-brand-ink hover:bg-brand-bg-alt">
          {busy ? "Uploading…" : "↑ Attach a PDF"}
          <input
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              await onPickPdf(f);
              e.target.value = "";
            }}
          />
        </label>
        <div className="flex items-center gap-1">
          <input
            value={linkUrl}
            onChange={(e) => onLinkUrlChange(e.target.value)}
            placeholder="https://… price list or commercial terms"
            className="h-9 w-64 rounded-lg border border-brand-line bg-white px-2 text-sm text-brand-ink outline-none focus:border-brand-teal"
          />
          <Button size="sm" variant="outline" disabled={!linkUrl.trim() || busy} onClick={() => void onAddLink()}>
            Add link
          </Button>
        </div>
      </div>
      {(assets.length > 0 || pendingPdf.length > 0 || pendingLinks.length > 0) && (
        <ul className="divide-y divide-brand-line rounded-lg border border-brand-line">
          {assets.map((a, i) => (
            <li key={`a-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate text-brand-ink">{a.name}</p>
                <p className="text-[11px] uppercase tracking-wide text-brand-muted">
                  {a.kind === "link" ? "Terms link" : "PDF attachment"}
                </p>
              </div>
              <button
                className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                disabled={busy}
                onClick={() => onRemoveAsset(i)}
              >
                Remove
              </button>
            </li>
          ))}
          {!isEdit &&
            pendingPdf.map((f, i) => (
              <li key={`p-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-brand-ink">{f.name}</p>
                  <p className="text-[11px] uppercase tracking-wide text-brand-muted">PDF attachment (saved with card)</p>
                </div>
                <button className="text-xs font-medium text-red-600 hover:underline" onClick={() => onRemovePendingPdf(i)}>
                  Remove
                </button>
              </li>
            ))}
          {!isEdit &&
            pendingLinks.map((l, i) => (
              <li key={`l-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-brand-ink">{l.url}</p>
                  <p className="text-[11px] uppercase tracking-wide text-brand-muted">Terms link (saved with card)</p>
                </div>
                <button className="text-xs font-medium text-red-600 hover:underline" onClick={() => onRemovePendingLink(i)}>
                  Remove
                </button>
              </li>
            ))}
        </ul>
      )}
      {!isEdit && (
        <p className="text-[11px] text-brand-muted">Files and links are uploaded and attached when you save the card.</p>
      )}
    </>
  );
}
