import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "~/utils/tailwindUtils";

type MarkdownContentProps = {
  children: string;
  className?: string;
};

// Raw HTML is ignored by react-markdown, and images are dropped so user
// content can't load remote trackers.
export const MarkdownContent = ({
  children,
  className,
}: MarkdownContentProps) => (
  <div className={cn("prose max-w-none dark:prose-invert", className)}>
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      disallowedElements={["img"]}
      components={{
        a: ({ node: _node, ...props }) => (
          <a {...props} target="_blank" rel="noopener noreferrer" />
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  </div>
);
