const DISALLOWED_SVG_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "audio",
  "video"
]);

function isUnsafeUri(value: string): boolean {
  // Strip ASCII control characters and whitespace before scheme inspection
  const normalized = Array.from(value)
    .filter((ch) => ch.charCodeAt(0) > 0x20)
    .join("")
    .toLowerCase();
  return (
    normalized.startsWith("javascript:") ||
    normalized.startsWith("vbscript:") ||
    normalized.startsWith("data:text/html") ||
    normalized.startsWith("data:application/")
  );
}

/**
 * Parses an SVG string with DOMParser and strips executable elements,
 * event-handler attributes (`on*`), and unsafe URI schemes before
 * returning `{ size, innerHtml }` for inline rendering.
 */
export function parseAndSanitizeSvg(
  rawSvg: string
): { size: number; innerHtml: string } | null {
  if (typeof DOMParser === "undefined") {
    return null;
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, "image/svg+xml");
  const svgEl = doc.documentElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") {
    return null;
  }

  const viewBox = svgEl.getAttribute("viewBox") ?? "";
  const vbParts = viewBox.trim().split(/[\s,]+/).map(Number);
  const size =
    vbParts.length === 4 && Number.isFinite(vbParts[2]) && vbParts[2] > 0
      ? vbParts[2]
      : 2048;

  const walker = doc.createTreeWalker(svgEl, NodeFilter.SHOW_ELEMENT);
  const toRemove: Element[] = [];
  let node = walker.nextNode();
  while (node) {
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (DISALLOWED_SVG_TAGS.has(tag)) {
      toRemove.push(el);
    } else {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith("on")) {
          el.removeAttribute(attr.name);
        } else if (
          (name === "href" || name === "xlink:href" || name === "src") &&
          isUnsafeUri(attr.value)
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }
    node = walker.nextNode();
  }

  for (const el of toRemove) {
    el.parentNode?.removeChild(el);
  }

  return { size, innerHtml: svgEl.innerHTML };
}
