/*
 * Text size, for everyone (signed in or not, on every plan).
 *
 * Almost every size on the site is in rem, so changing the root font size scales text, spacing and controls
 * together. The choice is kept in this browser (localStorage), so it applies before the page paints, and, for
 * signed-in people, in their account preferences, so it follows them to other devices.
 */
export const TEXT_SIZES = [
  { value: "standard", label: "Standard", scale: 1 },
  { value: "large", label: "Large", scale: 1.125 },
  { value: "larger", label: "Larger", scale: 1.25 },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]["value"];

export const TEXT_SIZE_KEY = "mimo-text-size";

export const isTextSize = (v: unknown): v is TextSize => TEXT_SIZES.some((s) => s.value === v);

/** Applies a size to the page and remembers it in this browser. */
export function applyTextSize(size: TextSize) {
  if (size === "standard") delete document.documentElement.dataset.text;
  else document.documentElement.dataset.text = size;
  try {
    if (size === "standard") localStorage.removeItem(TEXT_SIZE_KEY);
    else localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    /* storage blocked: the size still applies to this page */
  }
}

export function storedTextSize(): TextSize {
  try {
    const v = localStorage.getItem(TEXT_SIZE_KEY);
    return isTextSize(v) ? v : "standard";
  } catch {
    return "standard";
  }
}

/** Runs in <head> before the page paints, so a saved size never flashes in at the wrong size. */
export const TEXT_SIZE_BOOT = `try{var t=localStorage.getItem("${TEXT_SIZE_KEY}");if(t==="large"||t==="larger")document.documentElement.dataset.text=t}catch(e){}`;
