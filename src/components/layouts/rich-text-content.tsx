import type { ReactNode } from "react";
import {
  parseRichTextContent,
  type RichTextBlock,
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

function ContentBlock({ block, index }: { block: RichTextBlock; index: number }) {
  if (block.type === "unorderedList" || block.type === "orderedList") {
    const List = block.type === "unorderedList" ? "ul" : "ol";
    return (
      <List key={`${block.type}-${index}`}>
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}><InlineRuns runs={item} /></li>
        ))}
      </List>
    );
  }

  const children = <InlineRuns runs={block.children} />;
  if (block.type === "heading2") return <h2 key={`heading2-${index}`}>{children}</h2>;
  if (block.type === "heading3") return <h3 key={`heading3-${index}`}>{children}</h3>;
  if (block.type === "blockquote") return <blockquote key={`quote-${index}`}>{children}</blockquote>;
  return <p key={`paragraph-${index}`}>{children}</p>;
}

export function RichTextContent({ content }: { content: string }) {
  const document = parseRichTextContent(content);
  return document.blocks.map((block, index) => (
    <ContentBlock block={block} index={index} key={`${block.type}-${index}`} />
  ));
}
