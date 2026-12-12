import { GiftIcon, ShuffleIcon, StarIcon } from "lucide-react";

import { HeroGiftStack } from "~/components/layout/HeroGiftStack";
import { SignInTrigger } from "~/components/layout/SignInTrigger";
import { Button } from "~/components/ui/button";
import { cn } from "~/utils/tailwindUtils";

const steps = [
  {
    title: "1. Submit",
    description:
      "Everyone in the group adds one recommendation: a movie, show, game, book or anything else.",
    icon: GiftIcon,
    color: "bg-festive text-festive-foreground",
  },
  {
    title: "2. Draw",
    description:
      "Names are drawn in secret. You get someone else's rec, and nobody knows who picked what.",
    icon: ShuffleIcon,
    color: "bg-primary text-primary-foreground",
  },
  {
    title: "3. Review",
    description:
      "Watch it, play it or read it, then rate it out of five stars. Finally, find out who recommended it.",
    icon: StarIcon,
    color: "bg-gold text-gold-foreground",
  },
];

export const LandingHero = () => (
  <div className="space-y-20">
    <section className="relative grid items-center gap-8 overflow-hidden rounded-3xl border bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--color-festive)_16%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--color-primary)_16%,transparent),transparent_55%)] px-6 py-12 lg:grid-cols-2 lg:px-12 lg:py-16 festive:wrap-pattern">
      <div className="space-y-6 text-center lg:text-left">
        <p className="font-tag text-2xl text-festive">
          Secret Santa, but for recommendations
        </p>

        <h1 className="text-5xl leading-[1.05] font-semibold md:text-6xl">
          Everyone brings a rec.{" "}
          <span className="text-festive">Nobody knows whose.</span>
        </h1>

        <p className="mx-auto max-w-lg text-lg text-muted-foreground lg:mx-0">
          Swap a movie, show, game or book with your group. Names are drawn in
          secret, you check out what you got, and then you find out who sent it.
        </p>

        <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
          <SignInTrigger size="lg" redirectUrl="/events/new">
            Create an event
          </SignInTrigger>

          <Button asChild size="lg" variant="outline">
            <a href="#how-it-works">How it works</a>
          </Button>
        </div>
      </div>

      <HeroGiftStack />
    </section>

    <section id="how-it-works" className="scroll-mt-24 space-y-10">
      <h2 className="text-center text-3xl font-semibold">How it works</h2>

      <div className="relative grid gap-10 md:grid-cols-3">
        <div
          aria-hidden
          className="absolute top-7 right-[16.6%] left-[16.6%] hidden border-t-2 border-dashed border-festive/40 md:block"
        />

        {steps.map((step) => (
          <div
            key={step.title}
            className="relative flex flex-col items-center gap-3 text-center"
          >
            <span
              className={cn(
                "flex size-14 items-center justify-center rounded-full shadow-md ring-4 ring-background",
                step.color,
              )}
            >
              <step.icon className="size-6" />
            </span>

            <h3 className="font-display text-xl font-semibold">{step.title}</h3>

            <p className="max-w-xs text-muted-foreground">{step.description}</p>
          </div>
        ))}
      </div>
    </section>
  </div>
);
