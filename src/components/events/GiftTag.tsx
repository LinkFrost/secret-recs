import { cn } from "~/utils/tailwindUtils";

// A hang tag: clipped top corners, a punched hole with a twine loop, and a
// dashed stitched border. The outer layer is the 1px border colour.
export const GiftTag = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "relative flex flex-col drop-shadow-[0_4px_6px_rgb(0_0_0/0.12)] transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-1 motion-reduce:transition-none",
      className,
    )}
  >
    <svg
      aria-hidden
      viewBox="0 0 48 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      className="pointer-events-none absolute -top-3.5 left-1/2 z-10 h-9 w-12 -translate-x-1/2 text-gold"
    >
      <path d="M24 33 C10 30 4 14 16 7 C26 1 39 8 35 20 C33 26 28 30 24 33 Z" />
    </svg>

    <div className="gift-tag-clip flex flex-1 flex-col bg-border p-px">
      <div className="gift-tag-clip relative flex flex-1 flex-col bg-card p-2">
        <span
          aria-hidden
          className="absolute top-3 left-1/2 z-10 size-3.5 -translate-x-1/2 rounded-full bg-background shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)] ring-2 ring-gold"
        />

        <div className="flex flex-1 flex-col rounded-lg border border-dashed border-border p-4 pt-8">
          {children}
        </div>
      </div>
    </div>
  </div>
);
