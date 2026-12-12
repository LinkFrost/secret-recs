import { GiftIcon } from "lucide-react";

import { SignInTrigger } from "~/components/layout/SignInTrigger";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

const steps = [
  {
    title: "1. Submit",
    description:
      "Everyone in the group adds one recommendation: a movie, show, game, book or anything else.",
  },
  {
    title: "2. Draw",
    description:
      "Names are drawn in secret. You get someone else's rec, and nobody knows who picked what.",
  },
  {
    title: "3. Review",
    description:
      "Watch it, play it or read it, then rate it out of five stars. Finally, find out who recommended it.",
  },
];

export const LandingHero = () => (
  <div className="space-y-16">
    <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_top,var(--color-festive)/12%,transparent_60%),radial-gradient(ellipse_at_bottom,var(--color-primary)/12%,transparent_60%)] px-4 py-16 text-center md:py-24">
      <GiftIcon className="mx-auto mb-4 size-12 text-festive" />

      <h1 className="text-5xl font-semibold md:text-7xl">Secret Recs</h1>

      <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground md:text-xl">
        Secret Santa, but for recommendations.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <SignInTrigger size="lg" redirectUrl="/events/new">
          Create an event
        </SignInTrigger>

        <Button asChild size="lg" variant="outline">
          <a href="#how-it-works">How it works</a>
        </Button>
      </div>
    </section>

    <section id="how-it-works" className="scroll-mt-24 space-y-6">
      <h2 className="text-center text-3xl font-semibold">How it works</h2>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step) => (
          <Card key={step.title}>
            <CardHeader>
              <CardTitle className="font-display text-xl">
                {step.title}
              </CardTitle>
            </CardHeader>

            <CardContent className="text-muted-foreground">
              {step.description}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  </div>
);
