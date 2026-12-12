import { mediaTypeIcons } from "~/components/recommendations/MediaTypeBadge";
import { cn } from "~/utils/tailwindUtils";

const gifts = [
  {
    type: "movie",
    label: "Mystery movie",
    gradient: "from-festive to-festive/60",
    rotate: "-rotate-[9deg]",
    offset: "calc(-50% - 7.25rem) calc(-50% + 1.5rem)",
    delay: "0s",
  },
  {
    type: "game",
    label: "Mystery game",
    gradient: "from-primary to-primary/60",
    rotate: "rotate-[9deg]",
    offset: "calc(-50% + 7.25rem) calc(-50% + 2rem)",
    delay: "-2s",
  },
  {
    type: "book",
    label: "Mystery book",
    gradient: "from-gold to-gold/60",
    rotate: "rotate-0",
    offset: "-50% calc(-50% - 1rem)",
    delay: "-4s",
  },
] as const;

export const HeroGiftStack = () => (
  <div aria-hidden className="relative mx-auto h-80 w-full max-w-md">
    {gifts.map((gift) => {
      const Icon = mediaTypeIcons[gift.type];

      return (
        <div
          key={gift.type}
          className="absolute top-1/2 left-1/2"
          style={{ translate: gift.offset }}
        >
          <div
            className="animate-[float_6s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ animationDelay: gift.delay }}
          >
            <div
              className={cn(
                "w-40 overflow-hidden rounded-xl border bg-card shadow-xl",
                gift.rotate,
              )}
            >
              <div
                className={cn("relative h-40 bg-linear-to-br", gift.gradient)}
              >
                <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gold/90" />

                <span className="absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 bg-gold/90" />

                <span className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold ring-4 ring-gold/50" />

                <span className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground">
                  <Icon className="size-4" />
                </span>
              </div>

              <div className="space-y-0.5 p-3">
                <p className="font-tag text-base leading-none text-muted-foreground">
                  From: ???
                </p>

                <p className="font-display text-sm font-semibold">
                  {gift.label}
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    })}
  </div>
);
