import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { NotificationToaster, notify } from "@/components/notifications";

describe("NotificationToaster", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("deduplicates repeated messages, announces them, and dismisses after four seconds", () => {
    vi.useFakeTimers();
    render(<NotificationToaster />);
    act(() => notify({ ok: true, message: "Saved" }));
    act(() => notify({ ok: true, message: "Saved" }));
    expect(screen.getAllByText("Saved")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    act(() => vi.advanceTimersByTime(3999));
    expect(screen.getByText("Saved")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it("uses responsive fixed positioning without affecting document layout", () => {
    render(<NotificationToaster />);
    act(() => notify({ ok: true, message: "Updated" }));
    expect(screen.getByRole("status")).toHaveClass("fixed", "inset-x-4", "sm:right-6");
  });

  it("replaces a previous success when a later mutation succeeds", () => {
    render(<NotificationToaster />);
    act(() => notify({ ok: true, message: "Criterion updated." }));
    expect(screen.getByText("Criterion updated.")).toBeInTheDocument();
    act(() => notify({ ok: true, message: "Criterion deleted." }));
    expect(screen.queryByText("Criterion updated.")).not.toBeInTheDocument();
    expect(screen.getByText("Criterion deleted.")).toBeInTheDocument();
  });
});
