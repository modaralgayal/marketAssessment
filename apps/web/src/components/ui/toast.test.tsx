import { describe, it, expect } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { ToastProvider, useToast } from "./toast";

function Trigger() {
  const toast = useToast();
  return (
    <>
      <button onClick={() => toast.error("Boom")}>fail</button>
      <button onClick={() => toast.success("Done")}>ok</button>
    </>
  );
}

describe("toast", () => {
  it("renders error toasts with role=alert and dismisses them", () => {
    render(<ToastProvider><Trigger /></ToastProvider>);
    fireEvent.click(screen.getByText("fail"));
    expect(screen.getByRole("alert").textContent).toContain("Boom");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByText("Boom")).toBeNull();
  });

  it("renders success toasts as status", () => {
    render(<ToastProvider><Trigger /></ToastProvider>);
    fireEvent.click(screen.getByText("ok"));
    expect(screen.getByRole("status").textContent).toContain("Done");
  });
});
