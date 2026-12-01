/**
 * Block renderers for the voiden-sockets-grpcs plugin.
 *
 * Handles: socket-request (with smethod, surl and proto children),
 *          messages-node, grpc-messages-node
 */
import { esc, extractText, toText, renderCard, renderGrid, renderMethodBadge } from "./_helpers.js";
import type { Block, BlockPlugin } from "./_registry.js";

function renderProto(proto: Block): string {
  const a = proto.attrs || {};
  const rows = [
    ["Proto file", a.fileName],
    ["Package", a.packageName],
    ["Service", a.selectedService],
    ["Method", a.selectedMethod],
    ["Call type", a.callType],
  ].filter(([, value]) => toText(value) !== "");
  return rows.length ? renderCard("gRPC", renderGrid(["Field", "Value"], rows)) : "";
}

function renderSocketRequest(block: Block): string {
  const child = (type: string) => block.content?.find((c) => c.type === type);
  const method = extractText(child("smethod")?.content) || "WSS";
  const proto = child("proto");
  return `<div class="void-block void-request">
  ${renderMethodBadge(method)}
  <span class="request-url">${esc(extractText(child("surl")?.content))}</span>
</div>${proto ? renderProto(proto) : ""}`;
}

export default {
  types: ["socket-request", "messages-node", "grpc-messages-node"],
  copyable: ["socket-request"],
  render(block) {
    // Message logs are recorded session output (with headers), not documentation.
    return block.type === "socket-request" ? renderSocketRequest(block) : "";
  },
} satisfies BlockPlugin;
