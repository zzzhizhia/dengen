export function toKebabCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9一-鿿\-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

export function sanitizeTag(tag: string): string {
  return tag
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9一-鿿\-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export function generateFilename(
  title: string,
  tags: string[],
  ext: string,
  date: Date = new Date(),
): string {
  const Y = date.getFullYear();
  const M = pad(date.getMonth() + 1);
  const D = pad(date.getDate());
  const h = pad(date.getHours());
  const m = pad(date.getMinutes());
  const s = pad(date.getSeconds());
  const id = `${Y}${M}${D}T${h}${m}${s}`;

  const slug = toKebabCase(title);
  if (!slug) throw new Error("Title must contain at least one valid character");

  const extPart = ext.startsWith(".") ? ext : `.${ext}`;
  const cleaned = tags.map(sanitizeTag).filter(Boolean);
  const tagPart = cleaned.length > 0 ? `__${cleaned.join("_")}` : "";

  return `${id}--${slug}${tagPart}${extPart}`;
}
