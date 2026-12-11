import { beforeEach, describe, expect, it, vi } from "vitest";

const query = {
  update: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
};
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })) },
    from: vi.fn(() => query),
  })),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
import {
  parseCriterion,
  parseCriterionId,
  parseDeletionConfirmation,
  parseProjectId,
  parseSpecificationId,
  parseSpecificationInput,
} from "@/features/specifications/schemas";
import {
  deleteCriterion,
  deleteSpecification,
  toggleCriterion,
} from "@/features/specifications/actions";
import { revalidatePath } from "next/cache";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};
const id = "00000000-0000-0000-0000-000000000001";

beforeEach(() => vi.clearAllMocks());

describe("specification validation", () => {
  it("parses valid specification fields and statuses", () => {
    expect(
      parseSpecificationInput(
        form({ title: "  Portal  ", description: "Details", status: "in_progress" }),
      ),
    ).toEqual({ title: "Portal", description: "Details", status: "in_progress" });
  });
  it("rejects invalid titles and statuses", () => {
    expect(() =>
      parseSpecificationInput(form({ title: "", description: "", status: "draft" })),
    ).toThrow();
    expect(() =>
      parseSpecificationInput(form({ title: "Portal", description: "", status: "unknown" })),
    ).toThrow("Invalid specification status.");
  });
  it("validates IDs and criteria", () => {
    expect(parseSpecificationId(form({ id }))).toBe(id);
    expect(parseProjectId(form({ project_id: id }))).toBe(id);
    expect(parseCriterionId(form({ criterion_id: id }))).toBe(id);
    expect(parseCriterion(form({ description: "Must save" }))).toBe("Must save");
    expect(() => parseCriterion(form({ description: " " }))).toThrow();
    expect(() => parseCriterionId(form({ criterion_id: "not-an-id" }))).toThrow(
      "Invalid criterion id.",
    );
  });

  it("keeps validation messages safe and specific for inline action errors", () => {
    expect(() =>
      parseSpecificationInput(form({ title: "", description: "", status: "draft" })),
    ).toThrow("Title is required");
    expect(() => parseCriterion(form({ description: " " }))).toThrow("Criterion is required");
  });

  it("requires explicit deletion confirmation", () => {
    expect(() => parseDeletionConfirmation(form({}))).toThrow(
      "Explicit deletion confirmation is required.",
    );
    expect(() => parseDeletionConfirmation(form({ confirm_delete: "yes" }))).not.toThrow();
  });
});

describe("specification action validation", () => {
  it("returns typed failures for malformed criterion mutations", async () => {
    const invalid = form({ project_id: id, criterion_id: "bad", is_checked: "true" });
    await expect(toggleCriterion(invalid)).resolves.toEqual({
      ok: false,
      message: "Invalid criterion id.",
    });
    await expect(deleteCriterion(invalid)).resolves.toEqual({
      ok: false,
      message: "Invalid criterion id.",
    });
  });

  it("returns a typed failure when deletion is not explicitly confirmed", async () => {
    await expect(deleteSpecification(form({ id, project_id: id }))).resolves.toEqual({
      ok: false,
      message: "Explicit deletion confirmation is required.",
    });
  });

  it("deletes a criterion and returns success for client refresh", async () => {
    await expect(deleteCriterion(form({ project_id: id, criterion_id: id }))).resolves.toEqual({
      ok: true,
      message: "Criterion deleted.",
    });
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", id);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
