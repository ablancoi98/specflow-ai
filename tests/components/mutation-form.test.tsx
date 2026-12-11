import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MutationForm } from "@/components/mutation-form";
import { NotificationToaster } from "@/components/notifications";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  refresh.mockReset();
});

describe("MutationForm notification ordering", () => {
  it("announces deletion before the form is removed and supports the next notification after remount", async () => {
    const action = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, message: "Criterion deleted." })
      .mockResolvedValueOnce({ ok: true, message: "Criterion updated." });
    function Fixture({ mounted }: { mounted: boolean }) {
      return (
        <>
          <NotificationToaster />
          {mounted && (
            <MutationForm action={action}>
              <button type="submit">Delete criterion</button>
            </MutationForm>
          )}
        </>
      );
    }

    const view = render(<Fixture mounted />);
    fireEvent.click(screen.getByRole("button", { name: "Delete criterion" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Criterion deleted."));
    expect(refresh).toHaveBeenCalledTimes(1);

    view.rerender(<Fixture mounted={false} />);
    expect(screen.getByRole("status")).toHaveTextContent("Criterion deleted.");
    view.rerender(<Fixture mounted />);
    fireEvent.click(screen.getByRole("button", { name: "Delete criterion" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Criterion updated."));
    expect(refresh).toHaveBeenCalledTimes(2);
  });
});
