"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { DatePickerField } from "~/components/events/DatePickerField";
import { MarkdownEditor } from "~/components/markdown/MarkdownEditor";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { createEvent, updateEvent } from "~/server/events/actions";
import { eventSchema, type EventValues } from "~/utils/eventUtils";

const emptyValues: EventValues = {
  title: "",
  descriptionMd: "",
  submissionDeadline: null,
  reviewDeadline: null,
};

type EventFormProps = {
  eventId?: string;
  defaultValues?: EventValues;
};

export const EventForm = ({
  eventId,
  defaultValues = emptyValues,
}: EventFormProps) => {
  const router = useRouter();

  const form = useForm<EventValues>({
    resolver: zodResolver(eventSchema),
    defaultValues,
  });

  const handleSubmit = async (values: EventValues) => {
    if (eventId) {
      const result = await updateEvent(eventId, values);

      if (!result.ok) {
        toast.error(result.error);

        return;
      }

      toast.success("Event updated.");
      router.refresh();

      return;
    }

    const result = await createEvent(values);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Event created! Invite people to get started.");
    router.push(`/events/${result.data.eventId}/manage?section=participants`);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
      <FieldGroup>
        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="title">Title</FieldLabel>

              <Input
                {...field}
                id="title"
                placeholder="Family Movie Swap"
                aria-invalid={fieldState.invalid}
              />

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="descriptionMd"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="descriptionMd">Description</FieldLabel>

              <MarkdownEditor
                id="descriptionMd"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="What's this event about? Any rules or themes?"
                invalid={fieldState.invalid}
              />

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <Controller
            name="submissionDeadline"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="submissionDeadline">
                  Submission deadline
                </FieldLabel>

                <DatePickerField
                  id="submissionDeadline"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="No deadline"
                />

                <FieldDescription>
                  Informational only. Names are drawn when you draw them.
                </FieldDescription>
              </Field>
            )}
          />

          <Controller
            name="reviewDeadline"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="reviewDeadline">
                  Review deadline
                </FieldLabel>

                <DatePickerField
                  id="reviewDeadline"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="No deadline"
                />

                <FieldDescription>Informational only.</FieldDescription>
              </Field>
            )}
          />
        </div>

        <div className="flex justify-end gap-2">
          {!eventId && (
            <Button asChild type="button" variant="ghost">
              <Link href="/">Cancel</Link>
            </Button>
          )}

          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && <Spinner />}
            {eventId ? "Save changes" : "Create event"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
};
