import { Button } from "../../../components/ui/button";
import type { ManufacturerFileInfo } from "../../../lib/api";

interface CatalogueReferencePickerProps {
  /** Catalogue files attached to the manufacturer profile. */
  files: ManufacturerFileInfo[];
  /** Selected file ids. */
  selected: string[];
  onToggle: (id: string) => void;
  /** Navigate to the manufacturer profile's catalogue section (empty-state helper). */
  onGoToCatalogue?: () => void;
}

/** Choose which profile catalogue files this opportunity references (at least one is required). */
export function CatalogueReferencePicker({ files, selected, onToggle, onGoToCatalogue }: CatalogueReferencePickerProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-brand-line bg-brand-bg-alt/40 p-4">
      <p className="text-sm font-semibold text-brand-ink">
        Catalogue / product reference <span className="text-brand-teal">*</span>
      </p>
      <p className="text-xs text-brand-muted">
        Choose at least one PDF or link already attached to your manufacturer profile.
      </p>
      {files.length === 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-brand-muted">
            Attach a catalogue in Products &amp; Operations before saving this card.
          </p>
          {onGoToCatalogue && (
            <Button type="button" variant="outline" size="sm" onClick={onGoToCatalogue}>
              Go to catalogue →
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {files.map((f) => (
            <label
              key={f.id}
              className="flex cursor-pointer items-start gap-2 rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink"
            >
              <input
                type="checkbox"
                checked={selected.includes(f.id)}
                onChange={() => onToggle(f.id)}
                className="mt-0.5 accent-brand-teal"
              />
              <span className="min-w-0">
                <span className="block truncate">{f.originalName}</span>
                <span className="text-[11px] uppercase tracking-wide text-brand-muted">
                  {f.kind === "link" ? "Catalogue link" : "PDF attachment"}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
