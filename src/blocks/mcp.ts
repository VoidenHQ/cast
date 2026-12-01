/**
 * Block renderers for the voiden-mcp-client and voiden-mcp-tool plugins.
 *
 * Handles: mcp-connection (with mcpurl and mcpoperation children), mcp-response,
 *          tool (with toolparams and toolverifies children)
 */
import { esc, extractText, toText, renderCard, renderCodeCard, renderGrid, renderMethodBadge } from "./_helpers.js";
import type { Block, BlockPlugin } from "./_registry.js";

type Row = Record<string, unknown>;

function renderConnection(block: Block): string {
  const url = block.content?.find((c) => c.type === "mcpurl");
  const op = block.content?.find((c) => c.type === "mcpoperation")?.attrs || {};
  const kind = toText(op.capabilityType) || "tool";
  const target = kind === "resource" ? op.resourceUri : kind === "prompt" ? op.promptName : op.toolName;
  const args = toText(op.args);
  return `<div class="void-block void-request">
  ${renderMethodBadge("MCP")}
  <span class="request-url">${esc(extractText(url?.content))}</span>
</div>${renderCard("MCP Operation", renderGrid(["Type", "Name"], [[kind, target]]))}${
    args && args !== "{}" ? renderCodeCard("Arguments", "json", args) : ""
  }`;
}

function renderTool(block: Block): string {
  const a = block.attrs || {};
  const rowsOf = (type: string) =>
    (block.content?.find((c) => c.type === type)?.attrs?.rows as Row[] | undefined) || [];
  const params = rowsOf("toolparams");
  const verifies = rowsOf("toolverifies");
  const hints = Object.entries((a.annotations as Row) || {})
    .filter(([, on]) => on === true)
    .map(([name]) => name)
    .join(", ");
  const identity = [
    ["Name", a.name],
    ["Title", a.title],
    ["Description", a.description],
    ["Hints", hints],
  ].filter(([, value]) => toText(value) !== "");
  let html = renderCard("MCP Tool", renderGrid(["Field", "Value"], identity));
  if (params.length) {
    html += renderCard("Tool Parameters", renderGrid(
      ["Name", "Type", "Required", "Description"],
      params.map((p) => [p.name, p.type, p.required ? "yes" : "no", p.description]),
    ));
  }
  if (verifies.length) {
    html += renderCard("Tool Verification", renderGrid(
      ["Section", "Role", "Cadence", "Mode"],
      verifies.map((v) => [v.sectionLabel, v.role, v.cadence, v.mode]),
    ));
  }
  return html;
}

export default {
  types: ["mcp-connection", "mcp-response", "tool"],
  copyable: ["mcp-connection", "tool"],
  render(block) {
    switch (block.type) {
      case "mcp-connection":
        return renderConnection(block);
      case "tool":
        return renderTool(block);
      default:
        return "";
    }
  },
} satisfies BlockPlugin;
