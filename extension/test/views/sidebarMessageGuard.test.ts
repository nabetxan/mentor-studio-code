import { describe, expect, it } from "vitest";

import { isWellFormedSidebarMessage } from "../../src/views/sidebarMessageGuard";

describe("isWellFormedSidebarMessage", () => {
  it.each([
    { type: "ready" },
    { type: "copy", text: "hi" },
    { type: "runSetup" },
    { type: "runSetup", source: "settingsManual" },
    { type: "selectFile", field: "spec" },
    { type: "clearFile", field: "plan" },
    { type: "setLocale", locale: "en" },
    { type: "setEnableMentor", value: false },
    { type: "setClaudeMdScope", value: "personal" },
    { type: "mergeTopic", fromKey: "t_1", toKey: "t_2" },
    { type: "updateTopicLabel", key: "t_1", newLabel: "x" },
    { type: "addTopic", label: "x" },
    { type: "deleteTopics", keys: ["t_1", "t_2"] },
    { type: "openFile", relativePath: "docs/a.md" },
    { type: "activatePlan", id: 3 },
    {
      type: "cleanupMentor",
      options: {
        mentorFolder: true,
        profile: false,
        entrypointFiles: true,
        wipeExternalDb: false,
      },
    },
    { type: "openDataLocation", path: "/anything" },
  ])("accepts %j", (msg) => {
    expect(isWellFormedSidebarMessage(msg)).toBe(true);
  });

  it.each([
    null,
    "ready",
    { type: "nope" },
    { type: "copy", text: 1 },
    { type: "runSetup", source: "evil" },
    { type: "selectFile", field: "../x" },
    { type: "setLocale", locale: "fr" },
    { type: "setEnableMentor", value: "true" },
    { type: "setClaudeMdScope", value: "global" },
    { type: "deleteTopics", keys: "t_1" },
    { type: "deleteTopics", keys: ["t_1", 2] },
    { type: "openFile", relativePath: 42 },
    { type: "activatePlan", id: "1; DROP TABLE plans" },
    { type: "pauseActivePlan", id: -1 },
    { type: "cleanupMentor", options: { mentorFolder: true } },
  ])("rejects %j", (msg) => {
    expect(isWellFormedSidebarMessage(msg)).toBe(false);
  });
});
