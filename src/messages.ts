// What the file readers, the library and the export say about a file or a
// photo they couldn't use. It is made in English, the text the console, the
// worker's answers and the library's report carry, and shown in the
// interface's language by matching it back to its message here. Each message
// is its own key in locales/; a message may only be made from this list.

export type Values = Readonly<Record<string, string | number>>;
type Translate = (key: string, values?: Values) => string;

export const MESSAGES = [
  // The library
  "The file can't be read.",
  "The file can't be read: {reason}",
  "It is already in the library as {name}.",
  "Its key matches {name}'s; this file can't be told apart from it.",
  "The LUT library is full. Remove LUTs you no longer use from the library, then add this file again.",
  // Reading a file
  "The file isn't text, so it can't be a .cube LUT",
  "The file isn't a .cube LUT or a PNG, TIFF or JPEG HaldCLUT",
  "The image can't be read: {reason}",
  "The table holds values that aren't numbers",
  "Its entries run blue fastest; read in that order.",
  "Level {level} is resampled to {size} nodes an axis.",
  "Its {nodes}-node table is resampled to {size} nodes an axis.",
  "no canvas to decode it on",
  // .cube files
  "The table entry on line {line} needs three numbers",
  "The table entry on line {line} isn't three numbers",
  "{keyword} on line {line} needs three numbers",
  "{keyword} on line {line} isn't three numbers",
  "{keyword} on line {line} needs two numbers",
  "{keyword} on line {line} isn't two numbers",
  "{keyword} on line {line} must run from a lower to a higher value",
  "{keyword} on line {line} must be a whole number from 2 to {max}",
  "{keyword} on line {line} comes after the table data",
  "{keyword} is given twice (line {line})",
  "Table data starts on line {line} before LUT_1D_SIZE or LUT_3D_SIZE",
  "The table has more entries than its size calls for (line {line})",
  'Line {line} isn\'t a keyword or a table entry: "{text}"',
  "{keyword} (line {line}): video-range LUTs aren't supported",
  "The file names no LUT_1D_SIZE or LUT_3D_SIZE",
  "LUT_1D_INPUT_RANGE is given without a 1D table",
  "LUT_3D_INPUT_RANGE is given without a 3D table",
  "DOMAIN_MIN must be below DOMAIN_MAX in every channel",
  "The table has {count} entries where its size calls for {expected}",
  "The table has {count} entries where its sizes call for {expected}",
  // HaldCLUT images
  "A {width} × {height} image isn't a HaldCLUT: it must be square, {min} to {max} pixels a side, a whole number cubed",
  "The image has pixels that aren't numbers",
  "The image is the size of a HaldCLUT, but its pixels don't follow a HaldCLUT's colour grid",
  // PNG
  "row {row} has an unknown filter ({filter})",
  "it isn't a PNG file",
  "the {chunk} chunk is cut short",
  "the {chunk} chunk is damaged (checksum)",
  "it uses an unknown compression or filter method",
  "interlaced PNGs aren't supported; save it without interlacing",
  "it has a chunk this reader doesn't know ({chunk})",
  "the file is cut short",
  "it has no image header",
  "it has an unknown colour type ({type})",
  "it is greyscale: a HaldCLUT needs colour",
  "{bits}-bit samples of this colour type aren't supported",
  "its palette is missing",
  "its image data is damaged",
  "its image data is cut short",
  "a pixel names a colour the palette doesn't have",
  // TIFF
  "its LZW data is damaged",
  "it isn't a TIFF file",
  "it lacks a required field (tag {tag})",
  "tiled TIFFs aren't supported; save it in strips",
  "TIFFs with separate colour planes aren't supported",
  "it isn't an RGB image",
  "its channels have different bit depths",
  "{bits}-bit floating-point samples aren't supported",
  "{bits}-bit integer samples aren't supported",
  "its predictor isn't supported",
  "its strips are missing",
  "a strip runs past the end of the file",
  "its Deflate data is damaged",
  "its compression ({compression}) isn't supported",
  "a strip is cut short",
  // Exporting a look
  "the photo isn't open in Develop",
  "the photo couldn't be rendered",
] as const;

export type Message = (typeof MESSAGES)[number];

/** A value of this name is itself a message, shown in the language too. */
const NESTED = "reason";

/** `message` in English, its `{name}` placeholders filled. */
export function english(message: Message, values: Values = {}): string {
  return message.replace(/\{(\w+)\}/g, (token, name: string) => (values[name] === undefined ? token : String(values[name])));
}

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Fewer placeholders first, so a message with fixed words where another has
// a placeholder ("The table entry on line …" against "{keyword} on line …")
// is the one matched.
const PATTERNS = MESSAGES.map((message) => {
  const names = [...message.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  const source = escapeRegExp(message).replace(/\\\{\w+\\\}/g, "([\\s\\S]*?)");
  return { message, names, pattern: new RegExp(`^${source}$`) };
}).sort((a, b) => a.names.length - b.names.length);

/** `text`, made by `english`, in the language `t` speaks; any other text, such
 *  as an error from the browser or the app, as it is. */
export function translateMessage(text: string, t: Translate): string {
  for (const { message, names, pattern } of PATTERNS) {
    const found = pattern.exec(text);
    if (!found) continue;
    const values: Record<string, string | number> = {};
    names.forEach((name, i) => {
      const value = found[i + 1];
      values[name] = name === NESTED ? translateMessage(value, t) : /^\d+$/.test(value) ? Number(value) : value;
    });
    return t(message, values);
  }
  return text;
}
