/**
 * Block renderers for the voiden-scripting plugin.
 *
 * Handles: pre_script, post_script
 */
import { toText, renderCodeCard } from "./_helpers.js";
import type { BlockPlugin } from "./_registry.js";

export default {
  types: ["pre_script", "post_script"],
  copyable: ["pre_script", "post_script"],
  render(block) {
    const language = toText(block.attrs?.language) || "javascript";
    const phase = block.type === "pre_script" ? "Pre-request" : "Post-response";
    return renderCodeCard(`${phase} Script (${language})`, language, block.attrs?.body);
  },
} satisfies BlockPlugin;
