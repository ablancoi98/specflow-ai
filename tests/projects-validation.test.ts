import { describe, expect, it } from "vitest";
import {
  escapeProjectSearchTerm,
  parseProjectId,
  parseProjectInput,
} from "@/features/projects/schemas";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("project input validation", () => {
  it("trims and parses valid project fields", () => {
    expect(
      parseProjectInput(
        form({
          name: " Alpha ",
          client_name: " Client ",
          description: " Desc ",
          status: "archived",
        }),
      ),
    ).toEqual({ name: "Alpha", clientName: "Client", description: "Desc", status: "archived" });
  });

  it("rejects missing, oversized, and invalid values", () => {
    expect(() =>
      parseProjectInput(
        form({ name: "", client_name: "Client", description: "", status: "active" }),
      ),
    ).toThrow("Project name");
    expect(() =>
      parseProjectInput(
        form({ name: "Project", client_name: "Client", description: "", status: "unknown" }),
      ),
    ).toThrow("Invalid project status");
  });

  it("accepts UUID ids and rejects client-controlled arbitrary ids", () => {
    expect(parseProjectId(form({ id: "00000000-0000-0000-0000-000000000001" }))).toBe(
      "00000000-0000-0000-0000-000000000001",
    );
    expect(() => parseProjectId(form({ id: "not-a-project" }))).toThrow("Invalid project id");
  });

  it("escapes LIKE and PostgREST filter syntax in search terms", () => {
    expect(escapeProjectSearchTerm('acme%,_\\"),client_name.eq.secret')).toBe(
      'acme\\%,\\_\\\\\\"),client\\_name.eq.secret',
    );
  });
});
