import { renderBlock, COPYABLE_TYPES } from "./blocks/_registry.js";
import type { Block, RenderContext } from "./blocks/_registry.js";
import type { ParsedNode, MdastNode, ProseMirrorNode } from "./parser.js";

function esc(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// --- Markdown AST to HTML ---

function renderMdastInline(children: MdastNode[] | undefined): string {
  if (!children) return "";
  return children
    .map((node) => {
      switch (node.type) {
        case "text":
          return esc(node.value || "");
        case "emphasis":
          return `<em>${renderMdastInline(node.children)}</em>`;
        case "strong":
          return `<strong>${renderMdastInline(node.children)}</strong>`;
        case "delete":
          return `<del>${renderMdastInline(node.children)}</del>`;
        case "inlineCode":
          return `<code>${esc(node.value || "")}</code>`;
        case "link":
          return `<a href="${esc(node.url || "")}">${renderMdastInline(node.children)}</a>`;
        case "image":
          return `<img src="${esc(node.url || "")}" alt="${esc(node.alt || "")}" />`;
        case "break":
          return "<br />";
        default:
          return node.value ? esc(node.value) : "";
      }
    })
    .join("");
}

function renderMdastNode(node: MdastNode): string {
  switch (node.type) {
    case "heading":
      return `<h${node.depth}>${renderMdastInline(node.children)}</h${node.depth}>`;
    case "paragraph":
      return `<p>${renderMdastInline(node.children)}</p>`;
    case "blockquote":
      return `<blockquote>${(node.children || []).map(renderMdastNode).join("\n")}</blockquote>`;
    case "list": {
      const tag = node.ordered ? "ol" : "ul";
      return `<${tag}>${(node.children || []).map(renderMdastNode).join("\n")}</${tag}>`;
    }
    case "listItem":
      return `<li>${(node.children || []).map(renderMdastNode).join("\n")}</li>`;
    case "code":
      return `<pre><code class="language-${esc(node.lang || "")}">${esc(node.value || "")}</code></pre>`;
    case "thematicBreak":
      return "<hr />";
    case "table": {
      let html = '<table class="md-table"><thead><tr>';
      if (node.children?.[0]) {
        for (const cell of node.children[0].children || []) {
          html += `<th>${renderMdastInline(cell.children)}</th>`;
        }
      }
      html += "</tr></thead><tbody>";
      for (const row of node.children?.slice(1) || []) {
        html += "<tr>";
        for (const cell of row.children || []) {
          html += `<td>${renderMdastInline(cell.children)}</td>`;
        }
        html += "</tr>";
      }
      html += "</tbody></table>";
      return html;
    }
    case "html":
      return node.value || "";
    default:
      if (node.children) return node.children.map(renderMdastNode).join("\n");
      return node.value ? `<p>${esc(node.value)}</p>` : "";
  }
}

function renderMarkdownNodes(children: MdastNode[]): string {
  return children.map(renderMdastNode).join("\n");
}

// --- Main renderer ---

/** Everything imports resolve against. `files` is keyed by project-root path, e.g. `/auth/login.void`. */
export interface SiteIndex {
  blocks: Map<string, Block>;
  files: Map<string, ParsedNode[]>;
}

const isSeparator = (node: ParsedNode) => node.type === "void" && node.block.type === "request-separator";

/** The nodes after a separator up to the next one, or null when the separator is missing. */
function sectionNodes(nodes: ParsedNode[], sectionUid: string): ParsedNode[] | null {
  const start = nodes.findIndex(
    (n) => n.type === "void" && isSeparator(n) && n.block.attrs?.uid === sectionUid,
  );
  if (start === -1) return null;
  const end = nodes.findIndex((n, i) => i > start && isSeparator(n));
  return nodes.slice(start + 1, end === -1 ? undefined : end);
}

function renderContext(site: SiteIndex, importing: Set<string>): RenderContext {
  return {
    blockIndex: site.blocks,
    renderBlock,
    renderImport(path, sectionUid) {
      const key = "/" + path.replace(/^\/+/, "");
      const target = site.files.get(key);
      const visit = `${key}#${sectionUid}`;
      if (!target || importing.has(visit)) return null;
      // The importing file's own separator already marks the boundary.
      const nodes = sectionUid
        ? sectionNodes(target, sectionUid)
        : target.slice(target[0] && isSeparator(target[0]) ? 1 : 0);
      if (!nodes) return null;
      const inner = renderContext(site, new Set(importing).add(visit));
      return nodes
        .map((n) => (n.type === "markdown" ? renderMarkdownNodes(n.children) : renderBlock(n.block, inner)))
        .join("\n");
    },
  };
}

/**
 * Wrap a rendered void block with a copy-to-voiden button.
 */
function wrapWithCopyButton(blockHtml: string, prosemirrorJson: ProseMirrorNode | undefined, blockType: string): string {
  if (!prosemirrorJson || !COPYABLE_TYPES.has(blockType)) return blockHtml;

  const jsonStr = JSON.stringify(prosemirrorJson);
  const encoded = Buffer.from(jsonStr, "utf-8").toString("base64");

  return `<div class="void-block-wrapper">
  ${blockHtml}
  <button class="copy-block-btn" data-block="${encoded}" onclick="copyVoidBlock(this)" title="Copy to Voiden">
    <svg class="copy-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
    <svg class="check-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    <span class="copy-label">Copy to Voiden</span>
  </button>
</div>`;
}

/**
 * Collect all void blocks on the page in reverse order.
 */
export function collectPageBlocks(nodes: ParsedNode[]): ProseMirrorNode[] {
  const blocks = nodes
    // Only copyable types: session output such as recorded responses carries headers and tokens.
    .filter((n): n is Extract<ParsedNode, { type: "void" }> =>
      n.type === "void" && !!(n as any).prosemirrorJson && (n.block.type === "table" || COPYABLE_TYPES.has(n.block.type))
    )
    .map((n) => n.prosemirrorJson);
  return blocks.reverse();
}

const REQUEST_TYPES = new Set(["request", "socket-request", "gqlquery", "mcp-connection"]);

/**
 * Collect only request void blocks, reversed for correct paste order.
 */
export function collectRequestBlocks(nodes: ParsedNode[]): ProseMirrorNode[] {
  const blocks = nodes
    .filter((n): n is Extract<ParsedNode, { type: "void" }> =>
      n.type === "void" && !!(n as any).prosemirrorJson && REQUEST_TYPES.has((n as any).block.type)
    )
    .map((n) => n.prosemirrorJson);
  return blocks.reverse();
}

/**
 * Render parsed nodes (from parseVoidFile) into HTML body content.
 */
export function renderNodes(nodes: ParsedNode[], site: SiteIndex): string {
  return nodes
    .map((node) => {
      if (node.type === "markdown") {
        return renderMarkdownNodes(node.children);
      }
      if (node.type === "void") {
        const blockHtml = renderBlock(node.block, renderContext(site, new Set()));
        if (!blockHtml) return "";
        return wrapWithCopyButton(blockHtml, node.prosemirrorJson, node.block.type);
      }
      return "";
    })
    .join("\n");
}
