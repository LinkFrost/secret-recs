"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PartyPopperIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Confetti } from "~/components/festive/Confetti";
import { MarkdownEditor } from "~/components/markdown/MarkdownEditor";
import { StarRatingInput } from "~/components/reviews/StarRatingInput";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field";
import { Spinner } from "~/components/ui/spinner";
import { UserAvatar } from "~/components/users/UserAvatar";
import { upsertReview } from "~/server/reviews/actions";
import { reviewSchema, type ReviewValues } from "~/utils/reviewUtils";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type ReviewFormProps = {
  eventId: string;
  recommendationId: string;
  defaultValues?: ReviewValues;
};

export const ReviewForm = ({
  eventId,
  recommendationId,
  defaultValues,
}: ReviewFormProps) => {
  const router = useRouter();

  const [revealed, setRevealed] = useState<PublicUser | null>(null);

  const recHref = `/events/${eventId}/recs/${recommendationId}`;

  const form = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: defaultValues ?? { score: 0, reviewMd: "" },
  });

  const handleSubmit = async (values: ReviewValues) => {
    const result = await upsertReview(eventId, values);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    if (result.data.firstReview && result.data.recommender) {
      setRevealed(result.data.recommender);

      return;
    }

    toast.success("Review saved.");
    router.push(recHref);
  };

  return (
    <>
      <Confetti active={revealed !== null} />

      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <FieldGroup>
          <Controller
            name="score"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="score">Rating</FieldLabel>

                <StarRatingInput
                  id="score"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="reviewMd"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="reviewMd">Review</FieldLabel>

                <MarkdownEditor
                  id="reviewMd"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="What did you think?"
                  rows={8}
                  invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <div className="flex justify-end gap-2">
            <Button asChild type="button" variant="ghost">
              <Link href={`/events/${eventId}?tab=draw`}>Cancel</Link>
            </Button>

            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Spinner />}
              {defaultValues ? "Save changes" : "Post review"}
            </Button>
          </div>
        </FieldGroup>
      </form>

      <Dialog
        open={revealed !== null}
        onOpenChange={(open) => {
          if (!open) router.push(recHref);
        }}
      >
        <DialogContent className="text-center sm:max-w-sm">
          <DialogHeader className="items-center">
            <PartyPopperIcon className="size-10 text-gold" />

            <DialogTitle className="font-tag text-4xl">
              Your recommender was…
            </DialogTitle>

            <DialogDescription className="sr-only">
              The person who recommended what you just reviewed.
            </DialogDescription>
          </DialogHeader>

          {revealed && (
            <div className="flex flex-col items-center gap-2">
              <UserAvatar user={revealed} className="size-16" />

              <p className="text-xl font-semibold">
                {getDisplayName(revealed)}
              </p>
            </div>
          )}

          <DialogFooter className="sm:justify-center">
            <Button onClick={() => router.push(recHref)}>
              See the full rec
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
