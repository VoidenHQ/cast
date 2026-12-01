/**
 * Block renderers for the voiden-stitch plugin.
 *
 * Handles: stitch
 */
import { toText, renderCard, renderGrid } from "./_helpers.js";
import type { BlockPlugin } from "./_registry.js";

// `include` and `exclude` are JSON arrays stored as strings.
function globs(value: unknown): string {
  try {
    const parsed: unknown = JSON.parse(toText(value));
    return Array.isArray(parsed) ? parsed.join(", ") : toText(value);
  } catch {
    return toText(value);
  }
}

export default {
  types: ["stitch"],
  copyable: ["stitch"],
  render(block) {
    const a = block.attrs || {};
    const rows = [
      ["Include", globs(a.include)],
      ["Exclude", globs(a.exclude)],
      ["Environment", a.environment],
      ["Stop on failure", a.stopOnFailure],
      ["Run in parallel", a.parallel],
      ["Isolate files", a.isolateFiles],
      ["Delay between files (ms)", a.delayBetweenFiles],
    ].filter(([, value]) => toText(value) !== "");
    return renderCard("Stitch Runner", renderGrid(["Setting", "Value"], rows));
  },
} satisfies BlockPlugin;
