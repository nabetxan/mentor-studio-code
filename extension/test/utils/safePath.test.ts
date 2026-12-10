import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isRowId, resolveInsideRoot } from "../../src/utils/safePath";

const root = resolve("/tmp/ws-root");

describe("resolveInsideRoot", () => {
  it("resolves workspace-relative paths", () => {
    expect(resolveInsideRoot(root, "docs/plan.md")).toBe(
      join(root, "docs", "plan.md"),
    );
    expect(resolveInsideRoot(root, ".mentor/current-task.md")).toBe(
      join(root, ".mentor", "current-task.md"),
    );
  });

  it("accepts absolute paths that are inside the root", () => {
    expect(resolveInsideRoot(root, join(root, "a.md"))).toBe(join(root, "a.md"));
  });

  it("rejects traversal outside the root", () => {
    expect(resolveInsideRoot(root, "../secret.md")).toBeNull();
    expect(resolveInsideRoot(root, "docs/../../secret.md")).toBeNull();
    expect(resolveInsideRoot(root, "/etc/passwd")).toBeNull();
    expect(resolveInsideRoot(root, resolve("/tmp/ws-root-other/a.md"))).toBeNull();
  });

  it("allows names that merely start with dots", () => {
    expect(resolveInsideRoot(root, "..notes.md")).toBe(join(root, "..notes.md"));
  });

  it("rejects symlinks inside the root that point outside it", () => {
    const base = mkdtempSync(join(tmpdir(), "safepath-"));
    try {
      const ws = join(base, "ws");
      const outside = join(base, "outside");
      mkdirSync(ws);
      mkdirSync(outside);
      writeFileSync(join(outside, "secret.md"), "x");
      writeFileSync(join(ws, "plan.md"), "x");
      symlinkSync(join(outside, "secret.md"), join(ws, "link.md"));
      symlinkSync(outside, join(ws, "linkdir"));

      expect(resolveInsideRoot(ws, "plan.md")).toBe(join(ws, "plan.md"));
      expect(resolveInsideRoot(ws, "link.md")).toBeNull();
      expect(resolveInsideRoot(ws, "linkdir/secret.md")).toBeNull();
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });

  it("rejects empty and NUL-containing input", () => {
    expect(resolveInsideRoot(root, "")).toBeNull();
    expect(resolveInsideRoot(root, "a\0.md")).toBeNull();
  });
});

describe("isRowId", () => {
  it("accepts positive safe integers only", () => {
    expect(isRowId(1)).toBe(true);
    expect(isRowId(0)).toBe(false);
    expect(isRowId(-1)).toBe(false);
    expect(isRowId(1.5)).toBe(false);
    expect(isRowId("1")).toBe(false);
    expect(isRowId("1; DROP TABLE plans")).toBe(false);
    expect(isRowId(Number.NaN)).toBe(false);
  });
});
