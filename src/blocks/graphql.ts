/**
 * Block renderers for the voiden-graphql plugin.
 *
 * Handles: gqlquery (with gqlurl and gqlbody children), gqlvariables,
 *          gqlsubscriptionevents
 */
import { esc, extractText, toText, renderCodeCard, renderMethodBadge } from "./_helpers.js";
import type { Block, BlockPlugin } from "./_registry.js";

function renderQuery(block: Block): string {
  const url = block.content?.find((c) => c.type === "gqlurl");
  const body = block.content?.find((c) => c.type === "gqlbody");
  const operation = toText(body?.attrs?.operationType) || "query";
  return `<div class="void-block void-request">
  ${renderMethodBadge("GQL")}
  <span class="request-url">${esc(extractText(url?.content))}</span>
</div>${body ? renderCodeCard(`GraphQL ${operation}`, "graphql", body.attrs?.body) : ""}`;
}

export default {
  types: ["gqlquery", "gqlvariables", "gqlsubscriptionevents"],
  copyable: ["gqlquery", "gqlvariables"],
  render(block) {
    switch (block.type) {
      case "gqlquery":
        return renderQuery(block);
      case "gqlvariables":
        return renderCodeCard("GraphQL Variables", "json", block.attrs?.body);
      default:
        // Live subscription events are session output, not documentation.
        return "";
    }
  },
} satisfies BlockPlugin;
