import { extractText } from "../parser.js";
import type { Block, CellNode } from "./_registry.js";

export { extractText };

export function esc(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function escAttr(str: string): string {
  return esc(str).replace(/'/g, "&#39;");
}

// --- Shared rendering primitives ---

/**
 * Render a method badge (GET, POST, etc.)
 */
export function renderMethodBadge(method: string): string {
  const m = (method || "GET").toUpperCase();
  return `<span class="method-badge method-${m.toLowerCase()}">${esc(m)}</span>`;
}

/**
 * Stringify a YAML scalar or object for display. Unlike `x || ""`, keeps 0 and false.
 */
export function toText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
}

/**
 * Render `data` rows under `headers`. Every value is escaped.
 */
export function renderGrid(headers: string[], data: unknown[][]): string {
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = data
    .map((cells) => `<tr>${cells.map((c) => `<td class="kv-value">${esc(toText(c))}</td>`).join("")}</tr>`)
    .join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/**
 * Render the rows of a block's `table` child, one column per header.
 */
export function renderTableChild(block: Block, headers: string[]): string {
  const rows = (block.content || []).find((c) => c.type === "table")?.rows || [];
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = headers
        .map((_, i) => `<td class="${i === 0 ? "kv-key" : "kv-value"}">${renderCellNode(row.cells[i])}</td>`)
        .join("");
      return `<tr${row.attrs?.disabled ? ' class="disabled"' : ""}>${cells}</tr>`;
    })
    .join("");
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/**
 * Render a labelled block shell.
 */
export function renderCard(label: string, inner: string): string {
  return `<div class="void-block void-kv-table">
  <div class="void-block-label">${esc(label)}</div>
  ${inner}
</div>`;
}

/**
 * Render a key-value table from a block that contains a `table` child with `rows`.
 */
export function renderKeyValueTable(block: Block, label: string): string {
  return renderCard(label, renderTableChild(block, ["Key", "Value"]));
}

/**
 * Render preformatted source under a label.
 */
export function renderCodeCard(label: string, language: string, source: unknown): string {
  return `<div class="void-block void-body">
  <div class="void-block-label">${esc(label)}</div>
  <pre><code class="language-${esc(language)}">${esc(toText(source))}</code></pre>
</div>`;
}

/**
 * Render a body block (JSON, XML, YAML, etc.)
 */
export function renderBodyBlock(block: Block, language: string): string {
  return renderCodeCard(`${language} Body`, language, block.attrs?.body);
}

/**
 * Render a cell node (text, fileLink, or mixed).
 */
export function renderCellNode(cell: CellNode): string {
  if (!cell) return "";
  if (cell.type === "text") return esc(cell.value || cell.text || "");
  if (cell.type === "fileLink") {
    const filename = (cell.attrs?.filename as string) || (cell.attrs?.filePath as string) || "";
    const href = ((cell.attrs?.filePath as string) || "").replace(/\.void$/, "");
    return `<a href="${esc(href)}" class="file-link">${esc(filename)}</a>`;
  }
  if (cell.type === "mixed" && cell.children) {
    return cell.children.map(renderCellNode).join("");
  }
  return esc(extractText(cell));
}

/**
 * Extract content from a ProseMirror tableCell node.
 */
export function extractCellContent(cell: CellNode): string {
  if (!cell.content) return "";
  const content = cell.content;
  if (typeof content === "string") return esc(content);
  return (Array.isArray(content) ? content : [content])
    .map((para) => {
      if (!para.content) return "";
      if (typeof para.content === "string") return esc(para.content);
      return (Array.isArray(para.content) ? para.content : [para.content])
        .map((node) => {
          if (node.type === "text") return esc(node.text || node.value || "");
          if (node.type === "fileLink") {
            const filename = (node.attrs?.filename as string) || (node.attrs?.filePath as string) || "";
            const href = ((node.attrs?.filePath as string) || "").replace(/\.void$/, "");
            return `<a href="${esc(href)}" class="file-link">${esc(filename)}</a>`;
          }
          return esc(extractText(node.content));
        })
        .join("");
    })
    .join("");
}
