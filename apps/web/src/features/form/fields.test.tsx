import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { SelectField, MultiSelectDropdown, Field } from "./fields";

type Values = { country: string; tags: string[] };

function Harness() {
  const { control } = useForm<Values>({ defaultValues: { country: "", tags: [] } });
  return (
    <>
      <Field label="Country">
        <SelectField
          name="country"
          control={control}
          options={[
            { value: "FI", label: "Finland" },
            { value: "SE", label: "Sweden" },
          ]}
          placeholder="Select"
        />
      </Field>
      <Field label="Tags">
        <MultiSelectDropdown
          name="tags"
          control={control}
          options={[{ value: "a", label: "Alpha" }]}
          placeholder="Pick"
        />
      </Field>
    </>
  );
}

describe("form dropdowns", () => {
  it("Escape closes an open dropdown and returns focus to its trigger", () => {
    render(<Harness />);
    const trigger = screen.getByLabelText("Country") as HTMLButtonElement;
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(screen.getByText("Finland").closest("button") as HTMLElement, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });

  it("labels the multi-select trigger with its visible label", () => {
    render(<Harness />);
    const trigger = screen.getByLabelText("Tags");
    expect(trigger.tagName).toBe("BUTTON");
  });
});
