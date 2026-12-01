export const richTextContentPrefix = "ps-aura-rich-text:v1:";

export type RichTextMark = "bold" | "italic" | "underline" | "strike";
export type RichTextRun = { text: string; marks: RichTextMark[] };
export type RichTextBlock =
  | { type: "paragraph"; children: RichTextRun[] }
  | { type: "heading2"; children: RichTextRun[] }
  | { type: "heading3"; children: RichTextRun[] }
  | { type: "blockquote"; children: RichTextRun[] }
  | { type: "unorderedList"; items: RichTextRun[][] }
  | { type: "orderedList"; items: RichTextRun[][] };
export type RichTextDocument = { version: 1; blocks: RichTextBlock[] };

const supportedMarks: RichTextMark[] = ["bold", "italic", "underline", "strike"];
const maximumBlocks = 3000;
const maximumRuns = 50000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRichTextMark(value: unknown): value is RichTextMark {
  return typeof value === "string" && supportedMarks.some((mark) => mark === value);
}

function normalizeRuns(value: unknown, count: { runs: number }): RichTextRun[] {
  if (!Array.isArray(value)) throw new Error("Formatted content contains an invalid text block.");

  const runs: RichTextRun[] = [];
  for (const item of value) {
    count.runs += 1;
    if (count.runs > maximumRuns || !isRecord(item) || typeof item.text !== "string") {
      throw new Error("Formatted content contains too much text formatting.");
    }
    const sourceMarks = item.marks;
    if (!Array.isArray(sourceMarks) || !sourceMarks.every(isRichTextMark)) {
      throw new Error("Formatted content contains an unsupported text style.");
    }

    const marks = supportedMarks.filter((mark) => sourceMarks.includes(mark));
    const previous = runs[runs.length - 1];
    if (previous && previous.marks.join() === marks.join()) {
      previous.text += item.text;
    } else {
      runs.push({ text: item.text, marks });
    }
  }
  return runs;
}

export function normalizeRichTextDocument(
  value: unknown,
  maximumTextLength = 30000,
): RichTextDocument {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Array.isArray(value.blocks) ||
    value.blocks.length > maximumBlocks
  ) {
    throw new Error("Formatted content is invalid.");
  }

  const count = { runs: 0 };
  let textLength = 0;
  const blocks: RichTextBlock[] = value.blocks.map((item) => {
    if (!isRecord(item) || typeof item.type !== "string") {
      throw new Error("Formatted content contains an invalid block.");
    }

    if (item.type === "paragraph" || item.type === "heading2" ||
      item.type === "heading3" || item.type === "blockquote") {
      const children = normalizeRuns(item.children, count);
      textLength += children.reduce((length, run) => length + run.text.length, 0);
      if (item.type === "paragraph") return { type: "paragraph", children };
      if (item.type === "heading2") return { type: "heading2", children };
      if (item.type === "heading3") return { type: "heading3", children };
      return { type: "blockquote", children };
    }

    if (item.type === "unorderedList" || item.type === "orderedList") {
      if (!Array.isArray(item.items) || item.items.length > maximumBlocks) {
        throw new Error("Formatted content contains an invalid list.");
      }
      const items = item.items.map((listItem) => normalizeRuns(listItem, count));
      textLength += items.reduce(
        (length, runs) => length + runs.reduce((runLength, run) => runLength + run.text.length, 0),
        0,
      );
      return item.type === "unorderedList"
        ? { type: "unorderedList", items }
        : { type: "orderedList", items };
    }

    throw new Error("Formatted content contains an unsupported block type.");
  });

  if (textLength > maximumTextLength) {
    throw new Error(`Content must be ${maximumTextLength} characters or fewer.`);
  }

  return {
    version: 1,
    blocks: blocks.length
      ? blocks
      : [{ type: "paragraph", children: [] }],
  };
}

export function richTextPlainText(document: RichTextDocument): string {
  return document.blocks
    .map((block) =>
      block.type === "unorderedList" || block.type === "orderedList"
        ? block.items.map((item) => item.map((run) => run.text).join("")).join("\n")
        : block.children.map((run) => run.text).join(""),
    )
    .join("\n\n");
}

export function parseRichTextContent(
  content: string,
  maximumTextLength = 30000,
): RichTextDocument {
  if (!content.startsWith(richTextContentPrefix)) {
    const blocks = content
      .split(/\r?\n\s*\r?\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((text) => ({
        type: "paragraph" as const,
        children: [{ text, marks: [] as RichTextMark[] }],
      }));
    return normalizeRichTextDocument({ version: 1, blocks }, maximumTextLength);
  }

  if (content.length > maximumTextLength * 20 + 2048) {
    throw new Error("Formatted content is too large.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(content.slice(richTextContentPrefix.length));
  } catch {
    throw new Error("Formatted content could not be read.");
  }
  return normalizeRichTextDocument(parsed, maximumTextLength);
}

export function serializeRichTextContent(document: RichTextDocument): string {
  return `${richTextContentPrefix}${JSON.stringify(normalizeRichTextDocument(document))}`;
}

export function getRichTextPlainText(content: string): string {
  return richTextPlainText(parseRichTextContent(content));
}
