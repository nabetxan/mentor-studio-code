import type { WebviewMessage } from "@mentor-studio/shared";

import { isRowId } from "../utils/safePath";

const isString = (v: unknown): v is string => typeof v === "string";
const isBool = (v: unknown): v is boolean => typeof v === "boolean";
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && (v as unknown[]).every(isString);

const FILE_FIELDS: ReadonlySet<unknown> = new Set(["spec", "plan"]);
const LOCALES: ReadonlySet<unknown> = new Set(["ja", "en"]);
const CLAUDE_MD_SCOPES: ReadonlySet<unknown> = new Set(["project", "personal"]);
const SETUP_SOURCES: ReadonlySet<unknown> = new Set([
  "sidebarNoConfig",
  "sidebarMigration",
  "settingsManual",
]);

/**
 * Runtime shape check for messages from the sidebar webview. `WebviewMessage`
 * is a compile-time type only; this keeps a malformed or hostile payload
 * (e.g. from a compromised webview) from reaching the extension-host handlers.
 */
export function isWellFormedSidebarMessage(
  raw: unknown,
): raw is WebviewMessage {
  if (typeof raw !== "object" || raw === null) return false;
  const m = raw as Record<string, unknown>;
  switch (m.type) {
    case "ready":
    case "changeActivePlanFile":
    case "openPlanPanel":
    case "exportData":
    case "openExtensionsView":
      return true;
    case "copy":
      return isString(m.text);
    case "runSetup":
      return m.source === undefined || SETUP_SOURCES.has(m.source);
    case "selectFile":
    case "clearFile":
      return FILE_FIELDS.has(m.field);
    case "setLocale":
      return LOCALES.has(m.locale);
    case "setEnableMentor":
    case "setClaudeMdEnabled":
    case "setAgentsMdEnabled":
      return isBool(m.value);
    case "setClaudeMdScope":
      return CLAUDE_MD_SCOPES.has(m.value);
    case "mergeTopic":
      return isString(m.fromKey) && isString(m.toKey);
    case "updateTopicLabel":
      return isString(m.key) && isString(m.newLabel);
    case "addTopic":
      return isString(m.label);
    case "deleteTopics":
      return isStringArray(m.keys);
    case "openFile":
      return isString(m.relativePath);
    case "openDataLocation":
      // The path is ignored by the handler; accept any payload shape.
      return true;
    case "activatePlan":
    case "deactivatePlan":
    case "pauseActivePlan":
      return isRowId(m.id);
    case "cleanupMentor": {
      const o = m.options;
      if (typeof o !== "object" || o === null) return false;
      const opts = o as Record<string, unknown>;
      return (
        isBool(opts.mentorFolder) &&
        isBool(opts.profile) &&
        isBool(opts.entrypointFiles) &&
        isBool(opts.wipeExternalDb)
      );
    }
    default:
      return false;
  }
}
