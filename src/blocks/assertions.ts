/**
 * Block renderers for the simple-assertions plugin.
 *
 * Handles: assertions-table
 */
import { renderCard, renderTableChild } from "./_helpers.js";
import type { BlockPlugin } from "./_registry.js";

export default {
  types: ["assertions-table"],
  copyable: ["assertions-table"],
  render(block) {
    return renderCard("Assertions", renderTableChild(block, ["Description", "Field", "Operator", "Expected"]));
  },
} satisfies BlockPlugin;
