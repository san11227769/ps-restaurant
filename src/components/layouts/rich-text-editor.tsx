"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
} from "react";
import {
  normalizeRichTextDocument,
  parseRichTextContent,
  richTextPlainText,
  serializeRichTextContent,
  type RichTextBlock,
  type RichTextDocument,
  type RichTextMark,
  type RichTextRun,
} from "@/lib/public/rich-text";

function InlineRuns({ runs }: { runs: RichTextRun[] }) {
  return runs.map((run, index) => {
    let content: ReactNode = run.text;
    if (run.marks.includes("bold")) content = <strong>{content}</strong>;
    if (run.marks.includes("italic")) content = <em>{content}</em>;
    if (run.marks.includes("underline")) content = <u>{content}</u>;
    if (run.marks.includes("strike")) content = <s>{content}</s>;
    return <span key={`${index}-${run.text.slice(0, 20)}`}>{content}</span>;
  });
}

function EditableBlock({ block }: { block: RichTextBlock }) {
  if (block.type === "unorderedList" || block.type === "orderedList") {
    const List = block.type === "unorderedList" ? "ul" : "ol";
    return (
      <List>
        {block.items.map((item, index) => (
          <li key={index}><InlineRuns runs={item} /></li>
        ))}
      </List>
    );
  }

  const children = <InlineRuns runs={block.children} />;
  if (block.type === "heading2") return <h2>{children}</h2>;
  if (block.type === "heading3") return <h3>{children}</h3>;
  if (block.type === "blockquote") return <blockquote>{children}</blockquote>;
  return <p>{children}</p>;
}

function collectRuns(
  node: Node,
  marks: RichTextMark[],
  runs: RichTextRun[],
) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    if (text) runs.push({ text, marks });
    return;
  }
  if (!(node instanceof Element)) return;
  if (node.tagName === "BR") {
    runs.push({ text: "\n", marks });
    return;
  }

  const nextMarks = new Set(marks);
  if (node.tagName === "B" || node.tagName === "STRONG") nextMarks.add("bold");
  if (node.tagName === "I" || node.tagName === "EM") nextMarks.add("italic");
  if (node.tagName === "U") nextMarks.add("underline");
  if (node.tagName === "S" || node.tagName === "STRIKE" || node.tagName === "DEL") {
    nextMarks.add("strike");
  }
  for (const child of node.childNodes) {
    collectRuns(child, [...nextMarks], runs);
  }
}

function readEditableDocument(root: HTMLDivElement, maximumTextLength: number) {
  function readBlocks(nodes: Iterable<Node>): RichTextBlock[] {
    const blocks: RichTextBlock[] = [];
    let looseNodes: Node[] = [];

    const flushLooseNodes = () => {
      if (!looseNodes.length) return;
      const runs: RichTextRun[] = [];
      for (const node of looseNodes) collectRuns(node, [], runs);
      blocks.push({ type: "paragraph", children: runs });
      looseNodes = [];
    };

    for (const node of nodes) {
      if (!(node instanceof Element)) {
        looseNodes.push(node);
        continue;
      }

      if (node.tagName === "DIV") {
        flushLooseNodes();
        blocks.push(...readBlocks(node.childNodes));
        continue;
      }

      if (node.tagName === "UL" || node.tagName === "OL") {
        flushLooseNodes();
        const items = Array.from(node.children)
          .filter((child) => child.tagName === "LI")
          .map((item) => {
            const runs: RichTextRun[] = [];
            for (const child of item.childNodes) collectRuns(child, [], runs);
            return runs;
          });
        blocks.push({
          type: node.tagName === "UL" ? "unorderedList" : "orderedList",
          items,
        });
        continue;
      }

      const blockType =
        node.tagName === "H2" ? "heading2" :
        node.tagName === "H3" ? "heading3" :
        node.tagName === "BLOCKQUOTE" ? "blockquote" :
        node.tagName === "P" ? "paragraph" :
        null;
      if (!blockType) {
        looseNodes.push(node);
        continue;
      }

      flushLooseNodes();
      const runs: RichTextRun[] = [];
      for (const child of node.childNodes) collectRuns(child, [], runs);
      blocks.push({ type: blockType, children: runs });
    }

    flushLooseNodes();
    return blocks;
  }

  return normalizeRichTextDocument(
    { version: 1, blocks: readBlocks(root.childNodes) },
    maximumTextLength,
  );
}

type ToolbarCommand = {
  label: string;
  command: string;
  value?: string;
};

const toolbarCommands: ToolbarCommand[] = [
  { label: "Bold", command: "bold" },
  { label: "Italic", command: "italic" },
  { label: "Underline", command: "underline" },
  { label: "Heading 2", command: "formatBlock", value: "h2" },
  { label: "Heading 3", command: "formatBlock", value: "h3" },
  { label: "Paragraph", command: "formatBlock", value: "p" },
  { label: "Bulleted list", command: "insertUnorderedList" },
  { label: "Numbered list", command: "insertOrderedList" },
  { label: "Block quote", command: "formatBlock", value: "blockquote" },
];

export function RichTextEditor({
  name,
  label,
  initialContent = "",
  maximumLength,
}: {
  name: string;
  label: string;
  initialContent?: string;
  maximumLength: number;
}) {
  const [initialDocument] = useState<RichTextDocument>(() =>
    parseRichTextContent(initialContent, maximumLength),
  );
  const editorRef = useRef<HTMLDivElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<Range | null>(null);
  const [error, setError] = useState("");
  const [characterCount, setCharacterCount] = useState(
    richTextPlainText(initialDocument).length,
  );
  const encodedValue = serializeRichTextContent(initialDocument);

  const rememberSelection = useCallback(() => {
    const selection = window.getSelection();
    const root = editorRef.current;
    if (!selection || !root || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (root.contains(range.startContainer) && root.contains(range.endContainer)) {
      selectionRef.current = range.cloneRange();
    }
  }, []);

  const syncContent = useCallback(() => {
    const root = editorRef.current;
    const hiddenInput = hiddenInputRef.current;
    if (!root || !hiddenInput) return false;
    const document = readEditableDocument(root, maximumLength);
    const plainText = richTextPlainText(document);
    hiddenInput.value = serializeRichTextContent(document);
    setCharacterCount(plainText.length);
    if (plainText.trim()) setError("");
    rememberSelection();
    return Boolean(plainText.trim());
  }, [maximumLength, rememberSelection]);

  useEffect(() => {
    const editor = editorRef.current;
    const form = editor?.closest("form");
    if (!editor || !form) return;
    const editorElement = editor;

    function handleSubmit(event: Event) {
      if (syncContent()) return;
      event.preventDefault();
      setError(`${label} is required.`);
      editorElement.focus();
    }

    form.addEventListener("submit", handleSubmit);
    return () => form.removeEventListener("submit", handleSubmit);
  }, [label, syncContent]);

  function applyCommand(command: ToolbarCommand) {
    const selection = window.getSelection();
    if (selectionRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(selectionRef.current);
    }
    document.execCommand(command.command, false, command.value);
    syncContent();
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
    syncContent();
  }

  return (
    <div className="rich-text-field">
      <span className="rich-text-label">{label}</span>
      <div className="rich-text-editor">
        <div aria-label={`${label} formatting`} className="rich-text-toolbar" role="toolbar">
          {toolbarCommands.map((command) => (
            <button
              aria-label={command.label}
              key={command.label}
              onClick={() => applyCommand(command)}
              onMouseDown={(event) => event.preventDefault()}
              title={command.label}
              type="button"
            >
              {command.label === "Heading 2" ? "H2" :
                command.label === "Heading 3" ? "H3" :
                command.label === "Bulleted list" ? "• List" :
                command.label === "Numbered list" ? "1. List" :
                command.label === "Block quote" ? "Quote" :
                command.label === "Paragraph" ? "P" :
                command.label}
            </button>
          ))}
        </div>
        <div
          aria-label={label}
          aria-describedby={error ? `${name}-error` : undefined}
          aria-invalid={error ? true : undefined}
          aria-multiline="true"
          aria-required="true"
          className="rich-text-surface"
          contentEditable
          data-placeholder={`Write ${label.toLowerCase()} here…`}
          onInput={syncContent}
          onKeyUp={rememberSelection}
          onMouseUp={rememberSelection}
          onPaste={handlePaste}
          onDrop={(event) => event.preventDefault()}
          ref={editorRef}
          role="textbox"
          suppressContentEditableWarning
        >
          {initialDocument.blocks.map((block, index) => (
            <EditableBlock block={block} key={`${block.type}-${index}`} />
          ))}
        </div>
        <input
          defaultValue={encodedValue}
          name={name}
          ref={hiddenInputRef}
          type="hidden"
        />
      </div>
      {error ? (
        <p className="field-error" id={`${name}-error`} role="alert">
          {error}
        </p>
      ) : null}
      <div className="rich-text-footer">
        <span>Use the toolbar to format headings, text, and lists.</span>
        <span className={characterCount > maximumLength ? "is-over-limit" : undefined}>
          {characterCount.toLocaleString()} / {maximumLength.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
