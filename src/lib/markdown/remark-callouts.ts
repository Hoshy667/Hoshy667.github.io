/**
 * Remark plugin transforming Obsidian/Quartz callouts:
 *   > [!info] Optional Title
 *   > Body text
 *   > [!tip]- Collapsed by default
 *   > [!note]+ Expanded by default
 *
 * Emits exact Quartz v5 `.callout[data-callout="<type>"]` DOM structure so
 * `src/styles/callouts.css` renders icons, translucent borders, and collapse toggles seamlessly.
 */

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

const CALLOUT_ALIASES: Record<string, string> = {
  note: "note",
  abstract: "abstract",
  summary: "abstract",
  tldr: "abstract",
  info: "info",
  todo: "todo",
  tip: "tip",
  hint: "tip",
  important: "tip",
  success: "success",
  check: "success",
  done: "success",
  question: "question",
  help: "question",
  faq: "question",
  warning: "warning",
  caution: "warning",
  attention: "warning",
  failure: "failure",
  fail: "failure",
  missing: "failure",
  danger: "danger",
  error: "danger",
  bug: "bug",
  example: "example",
  quote: "quote",
  cite: "quote",
  // Academic callout conveniences mapped onto Quartz semantic palettes
  theorem: "abstract",
  lemma: "abstract",
  proposition: "abstract",
  definition: "info",
  remark: "note",
  proof: "quote",
};

const CALLOUT_HEADER_RE = /^\[!([a-zA-Z0-9_-]+)\]([+-])?(?:[ \t]+([^\n]*))?(?:\n([\s\S]*))?$/;

function capitalize(str: string): string {
  return str.length ? str[0].toUpperCase() + str.slice(1) : str;
}

function transformNode(node: MdastNode): void {
  if (!node.children || !Array.isArray(node.children)) return;

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.type === "blockquote" && child.children && child.children.length > 0) {
      const firstBlock = child.children[0];
      if (
        firstBlock.type === "paragraph" &&
        firstBlock.children &&
        firstBlock.children.length > 0 &&
        firstBlock.children[0].type === "text" &&
        typeof firstBlock.children[0].value === "string"
      ) {
        const firstTextValue = firstBlock.children[0].value;
        const match = CALLOUT_HEADER_RE.exec(firstTextValue);
        if (match) {
          const rawType = match[1].toLowerCase();
          const canonicalType = CALLOUT_ALIASES[rawType] ?? "note";
          const foldChar = match[2]; // "+" | "-" | undefined
          const explicitTitle = match[3]?.trim();
          const remainderInFirstText = match[4];

          // Build title inline nodes: if explicit title exists or inline nodes exist on line 1
          const titleChildren: MdastNode[] = [];
          const bodyFirstParaChildren: MdastNode[] = [];

          if (explicitTitle) {
            titleChildren.push({ type: "text", value: explicitTitle });
          }

          if (remainderInFirstText !== undefined) {
            // There was a newline inside the first text node: everything after newline belongs to body.
            if (remainderInFirstText.length > 0) {
              bodyFirstParaChildren.push({ type: "text", value: remainderInFirstText });
            }
            for (let k = 1; k < firstBlock.children.length; k++) {
              bodyFirstParaChildren.push(firstBlock.children[k]);
            }
          } else {
            // Check if a soft/hard line break appears later inside firstBlock.children
            let seenBreak = false;
            for (let k = 1; k < firstBlock.children.length; k++) {
              const inlineNode = firstBlock.children[k];
              if (!seenBreak && inlineNode.type === "break") {
                seenBreak = true;
                continue;
              }
              if (
                !seenBreak &&
                inlineNode.type === "text" &&
                typeof inlineNode.value === "string" &&
                inlineNode.value.includes("\n")
              ) {
                const idx = inlineNode.value.indexOf("\n");
                const before = inlineNode.value.slice(0, idx);
                const after = inlineNode.value.slice(idx + 1);
                if (before.length > 0) {
                  titleChildren.push({ type: "text", value: before });
                }
                if (after.length > 0) {
                  bodyFirstParaChildren.push({ type: "text", value: after });
                }
                seenBreak = true;
                continue;
              }
              if (seenBreak) {
                bodyFirstParaChildren.push(inlineNode);
              } else {
                titleChildren.push(inlineNode);
              }
            }
          }

          if (titleChildren.length === 0) {
            titleChildren.push({ type: "text", value: capitalize(rawType) });
          }

          const contentChildren: MdastNode[] = [];
          if (bodyFirstParaChildren.length > 0) {
            contentChildren.push({
              type: "paragraph",
              children: bodyFirstParaChildren,
            });
          }
          for (let j = 1; j < child.children.length; j++) {
            contentChildren.push(child.children[j]);
          }

          const isCollapsible = foldChar === "+" || foldChar === "-";
          const isOpen = foldChar === "+";

          const headerChildren: MdastNode[] = [
            {
              type: "calloutIcon",
              data: {
                hName: "div",
                hProperties: { className: ["callout-icon"], ariaHidden: "true" },
              },
              children: [],
            },
            {
              type: "calloutTitleInner",
              data: {
                hName: "div",
                hProperties: { className: ["callout-title-inner"] },
              },
              children: titleChildren,
            },
          ];

          if (isCollapsible) {
            headerChildren.push({
              type: "calloutFoldIcon",
              data: {
                hName: "div",
                hProperties: { className: ["fold-callout-icon"], ariaHidden: "true" },
              },
              children: [],
            });
          }

          const titleNode: MdastNode = {
            type: "calloutTitle",
            data: {
              hName: isCollapsible ? "summary" : "div",
              hProperties: { className: ["callout-title"] },
            },
            children: headerChildren,
          };

          const contentNode: MdastNode = {
            type: "calloutContent",
            data: {
              hName: "div",
              hProperties: { className: ["callout-content"] },
            },
            children: contentChildren,
          };

          const wrapperProps: Record<string, unknown> = {
            className: isCollapsible ? ["callout", "is-collapsible"] : ["callout"],
            dataCallout: canonicalType,
            dataCalloutLabel: rawType,
          };
          if (isCollapsible && isOpen) {
            wrapperProps.open = true;
          }

          child.data = {
            hName: isCollapsible ? "details" : "div",
            hProperties: wrapperProps,
          };
          child.children = [titleNode, contentNode];
        }
      }
    }
    transformNode(child);
  }
}

export function remarkCallouts() {
  return (tree: unknown): void => {
    transformNode(tree as MdastNode);
  };
}
