// The one place that decides what counts as a word. Word extraction and
// paragraph boundaries both use it, so their counts can never disagree.
const EDGE_START = /^[^\p{L}\p{N}\p{M}\p{Extended_Pictographic}\p{Sc}]+/u;
const EDGE_END = /[^\p{L}\p{N}\p{M}\p{Extended_Pictographic}\p{Sc}%+#]+$/u;
const HAS_CONTENT = /[\p{L}\p{N}\p{Extended_Pictographic}]/u;

export function tokenize(text: string): string[] {
  return text
    .normalize('NFC')
    .split(/[\s—–…/]+/)
    .filter((token) => HAS_CONTENT.test(token))
    .map((token) => token.replace(EDGE_START, '').replace(EDGE_END, ''))
    .filter((token) => token.length > 0);
}

// Keeps link text and drops the address, heading marks and code fences.
export function stripMarkdown(text: string): string {
  return text
    .replace(/^```.*$/gm, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|`)/g, '');
}

// Splits by character, not by UTF-16 unit, so an emoji is never cut in half.
export function splitAtAnchor(text: string, anchorIndex: number): [string, string, string] {
  const chars = Array.from(text);
  const at = Math.min(Math.max(anchorIndex, 0), chars.length - 1);
  return [chars.slice(0, at).join(''), chars[at] ?? '', chars.slice(at + 1).join('')];
}
