import { describe, expect, it } from "vitest";
import { validateProjectName, validateRequiredText } from "@/lib/validation";
describe("foundation validation", () => {
  it("trims required text", () =>
    expect(validateRequiredText("  delivery  ", "Label")).toBe("delivery"));
  it("rejects blank text", () =>
    expect(() => validateRequiredText("   ", "Label")).toThrow("Label is required"));
  it("validates project names", () => {
    expect(validateProjectName("  Client portal  ")).toBe("Client portal");
    expect(() => validateProjectName("x".repeat(121))).toThrow("120 characters or fewer");
  });
});
