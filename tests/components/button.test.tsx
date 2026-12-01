import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("exposes its label and disabled state accessibly", () => {
    render(<Button disabled>Open workspace</Button>);

    const button = screen.getByRole("button", { name: "Open workspace" });

    expect(button).toBeDisabled();
    expect(button).toHaveClass("disabled:opacity-50");
  });
});
