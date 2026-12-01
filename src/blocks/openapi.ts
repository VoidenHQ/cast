/**
 * Block renderers for the openapi-import plugin.
 *
 * Handles: openapispecLink
 */
import { esc, toText, renderCard } from "./_helpers.js";
import type { BlockPlugin } from "./_registry.js";

export default {
  types: ["openapispecLink"],
  copyable: ["openapispecLink"],
  render(block) {
    // The spec file is not part of the published site, so it is named, not linked.
    const name = toText(block.attrs?.filename) || toText(block.attrs?.filePath);
    return renderCard("OpenAPI Spec", `<div class="void-file-link"><span class="file-link">${esc(name)}</span></div>`);
  },
} satisfies BlockPlugin;
