import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CatalogueReferencePicker } from "./CatalogueReferencePicker";
import { TermsAttachments } from "./TermsAttachments";
import type { ManufacturerFileInfo } from "../../../lib/api";

const files = [
  { id: "f1", originalName: "Price list.pdf", kind: "pdf" },
  { id: "f2", originalName: "Catalogue", kind: "link" },
] as unknown as ManufacturerFileInfo[];

describe("CatalogueReferencePicker", () => {
  it("shows the empty state and the catalogue shortcut when the profile has no files", () => {
    const onGoToCatalogue = vi.fn();
    render(
      <CatalogueReferencePicker files={[]} selected={[]} onToggle={vi.fn()} onGoToCatalogue={onGoToCatalogue} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /go to catalogue/i }));
    expect(onGoToCatalogue).toHaveBeenCalledTimes(1);
  });

  it("reports the toggled file id and reflects the selection", () => {
    const onToggle = vi.fn();
    render(<CatalogueReferencePicker files={files} selected={["f2"]} onToggle={onToggle} />);
    const first = screen.getByRole("checkbox", { name: /price list\.pdf/i });
    const second = screen.getByRole("checkbox", { name: /catalogue/i });
    expect((first as HTMLInputElement).checked).toBe(false);
    expect((second as HTMLInputElement).checked).toBe(true);
    fireEvent.click(first);
    expect(onToggle).toHaveBeenCalledWith("f1");
  });
});

describe("TermsAttachments", () => {
  const base = {
    isEdit: false,
    busy: false,
    assets: [],
    pendingPdf: [],
    pendingLinks: [],
    linkUrl: "",
    onLinkUrlChange: vi.fn(),
    onPickPdf: vi.fn(async () => {}),
    onAddLink: vi.fn(async () => {}),
    onRemoveAsset: vi.fn(),
    onRemovePendingPdf: vi.fn(),
    onRemovePendingLink: vi.fn(),
  };

  it("disables Add link until a URL is typed", () => {
    render(<TermsAttachments {...base} />);
    expect((screen.getByRole("button", { name: /add link/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("removes a staged link by its index in create mode", () => {
    const onRemovePendingLink = vi.fn();
    render(
      <TermsAttachments
        {...base}
        pendingLinks={[{ url: "https://a.example" }, { url: "https://b.example" }]}
        onRemovePendingLink={onRemovePendingLink}
      />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: /remove/i })[1]);
    expect(onRemovePendingLink).toHaveBeenCalledWith(1);
  });
});
