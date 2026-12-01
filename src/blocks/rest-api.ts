/**
 * Block renderers for the voiden-rest-api plugin.
 *
 * Handles: request, headers-table, query-table, path-table,
 *          url-table, multipart-table, cookies-table, options-table, json_body,
 *          xml_body, yml_body, restFile, response
 */
import {
  esc, extractText, toText, renderMethodBadge, renderKeyValueTable, renderBodyBlock, renderCard, renderCellNode,
  renderCodeCard, renderGrid,
} from "./_helpers.js";
import type { Block, BlockPlugin, CellNode } from "./_registry.js";

const TABLE_LABELS: Record<string, string> = {
  "headers-table": "Headers",
  "query-table": "Query Parameters",
  "path-table": "Path Parameters",
  "url-table": "URL Encoded Body",
  "multipart-table": "Multipart Form Data",
  "cookies-table": "Cookies",
  "options-table": "Request Options",
};

function renderRequestBlock(block: Block): string {
  let method = "GET";
  let url = "";
  for (const child of block.content || []) {
    if (child.type === "method") {
      method = extractText(child.content);
    } else if (child.type === "url") {
      url = extractText(child.content);
    }
  }
  return `<div class="void-block void-request">
  ${renderMethodBadge(method)}
  <span class="request-url">${esc(url)}</span>
</div>`;
}

function renderRestFileBlock(block: Block): string {
  const files = ((block.content || []) as CellNode[]).map(renderCellNode).join("");
  return renderCard("Binary File Body", `<div class="void-file-link">${files || "No file selected"}</div>`);
}

// Recorded headers are left out on purpose: they routinely carry tokens and cookies.
function renderResponseBlock(block: Block): string {
  const a = block.attrs || {};
  const summary = [
    ["Status", [a.status, a.statusText].map(toText).filter(Boolean).join(" ")],
    ["Duration (ms)", a.durationMs],
    ["Size (bytes)", a.size],
    ["Captured", a.capturedAt],
    ["Error", a.error],
  ].filter(([, value]) => toText(value) !== "");
  const body = toText(a.body);
  return renderCard("Recorded Response", renderGrid(["Field", "Value"], summary))
    + (body ? renderCodeCard(a.truncated ? "Response Body (truncated)" : "Response Body", "json", body) : "");
}

export default {
  types: [
    "request",
    "headers-table", "query-table", "path-table", "url-table", "multipart-table",
    "cookies-table", "options-table", "restFile", "response",
    "json_body", "jsonBody", "xml_body", "xmlBody", "yml_body", "ymlBody",
  ],
  copyable: [
    "request",
    "headers-table", "query-table", "path-table", "url-table", "multipart-table",
    "cookies-table", "options-table", "restFile",
    "json_body", "jsonBody", "xml_body", "xmlBody", "yml_body", "ymlBody",
  ],
  render(block) {
    switch (block.type) {
      case "request":
        return renderRequestBlock(block);
      case "headers-table":
      case "query-table":
      case "path-table":
      case "url-table":
      case "multipart-table":
      case "cookies-table":
      case "options-table":
        return renderKeyValueTable(block, TABLE_LABELS[block.type]);
      case "json_body":
      case "jsonBody":
        return renderBodyBlock(block, "json");
      case "xml_body":
      case "xmlBody":
        return renderBodyBlock(block, "xml");
      case "yml_body":
      case "ymlBody":
        return renderBodyBlock(block, "yaml");
      case "restFile":
        return renderRestFileBlock(block);
      case "response":
        return renderResponseBlock(block);
      default:
        return "";
    }
  },
} satisfies BlockPlugin;
