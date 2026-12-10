import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

/**
 * Resolve `candidate` against `root` and return the absolute path only when it
 * stays inside `root`. Returns null for anything that escapes (`../`, an
 * absolute path elsewhere on disk, a different drive on Windows, or a symlink
 * inside the workspace that points outside it).
 *
 * Used to gate file paths that arrive from webviews or from workspace data
 * (config.json, the DB) before the extension opens or reveals them, so a
 * crafted value cannot point the editor at files outside the workspace.
 */
export function resolveInsideRoot(
  root: string,
  candidate: string,
): string | null {
  if (typeof candidate !== "string" || candidate.length === 0) return null;
  if (candidate.includes("\0")) return null;
  const absRoot = resolve(root);
  const target = resolve(absRoot, candidate);
  // Lexical containment is not enough: a repository can ship a symlink inside
  // the workspace that points elsewhere. When the target exists, compare the
  // canonical (symlink-free, case-normalized) paths instead. A missing target
  // falls back to the lexical check — opening it will simply fail.
  const realRoot = tryRealpath(absRoot);
  const realTarget = tryRealpath(target);
  const contained =
    realRoot !== null && realTarget !== null
      ? isContained(realRoot, realTarget)
      : isContained(absRoot, target);
  return contained ? target : null;
}

function isContained(absRoot: string, target: string): boolean {
  const rel = relative(absRoot, target);
  if (rel === "") return true;
  if (isAbsolute(rel)) return false;
  return rel.split(/[\\/]/)[0] !== "..";
}

function tryRealpath(p: string): string | null {
  try {
    return realpathSync.native(p);
  } catch {
    return null;
  }
}

/** True when `value` is a positive safe integer (a valid SQLite row id). */
export function isRowId(value: unknown): value is number {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value > 0
  );
}
