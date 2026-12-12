"use client";

import { MarkdownContent } from "~/components/markdown/MarkdownContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";

type MarkdownEditorProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  rows?: number;
  invalid?: boolean;
};

export const MarkdownEditor = ({
  id,
  value,
  onChange,
  onBlur,
  placeholder,
  rows = 6,
  invalid,
}: MarkdownEditorProps) => (
  <Tabs defaultValue="write">
    <div className="flex items-center justify-between gap-2">
      <TabsList>
        <TabsTrigger value="write">Write</TabsTrigger>

        <TabsTrigger value="preview">Preview</TabsTrigger>
      </TabsList>

      <span className="text-xs text-muted-foreground">Markdown supported</span>
    </div>

    <TabsContent value="write">
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        rows={rows}
        aria-invalid={invalid}
      />
    </TabsContent>

    <TabsContent value="preview">
      <div className="min-h-24 rounded-md border bg-card p-3">
        {value.trim() ? (
          <MarkdownContent>{value}</MarkdownContent>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing to preview.</p>
        )}
      </div>
    </TabsContent>
  </Tabs>
);
