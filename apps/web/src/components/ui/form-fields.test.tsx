import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TextField, SelectField } from "./form-fields";

describe("profile form fields", () => {
  it("associates the label with the text input and marks it invalid when there is an error", () => {
    const onChange = vi.fn();
    render(
      <TextField label="Company name" required value="" onChange={onChange} error="Required" id="field-companyName" />,
    );
    const input = screen.getByLabelText(/company name/i) as HTMLInputElement;
    expect(input.id).toBe("field-companyName");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(input, { target: { value: "Acme" } });
    expect(onChange).toHaveBeenCalledWith("Acme");
  });

  it("associates the label with the select", () => {
    render(
      <SelectField
        label="Country"
        value=""
        onChange={vi.fn()}
        options={[{ value: "FI", label: "Finland" }]}
        id="field-country"
      />,
    );
    const select = screen.getByLabelText(/country/i) as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    expect(select.getAttribute("aria-invalid")).toBeNull();
  });
});
