"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { MarkdownEditor } from "~/components/markdown/MarkdownEditor";
import { MediaCover } from "~/components/recommendations/MediaCover";
import { MediaSearch } from "~/components/recommendations/MediaSearch";
import { mediaTypeIcons } from "~/components/recommendations/MediaTypeBadge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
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
import { Textarea } from "~/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import {
  deleteRecommendation,
  upsertRecommendation,
} from "~/server/recommendations/actions";
import { type MediaDetails } from "~/utils/mediaUtils";
import {
  mediaSourceLabels,
  mediaTypeLabels,
  mediaTypes,
  recommendationSchema,
  type MediaType,
  type RecommendationValues,
} from "~/utils/recommendationUtils";

const emptyValues: RecommendationValues = {
  type: "movie",
  title: "",
  releaseYear: "",
  creator: "",
  imageUrl: "",
  url: "",
  descriptionMd: "",
  recommendationReason: "",
  externalSource: null,
  externalId: null,
};

type RecommendationFormProps = {
  eventId: string;
  defaultValues?: RecommendationValues;
};

export const RecommendationForm = ({
  eventId,
  defaultValues,
}: RecommendationFormProps) => {
  const router = useRouter();

  const [isDeleting, setIsDeleting] = useState(false);

  const isEditing = defaultValues !== undefined;

  const form = useForm<RecommendationValues>({
    resolver: zodResolver(recommendationSchema),
    defaultValues: defaultValues ?? emptyValues,
  });

  const [type, imageUrl, externalSource] = useWatch({
    control: form.control,
    name: ["type", "imageUrl", "externalSource"],
  });

  const handleTypeChange = (next: string) => {
    if (!next) return;

    form.setValue("type", next as MediaType);
    form.setValue("externalSource", null);
    form.setValue("externalId", null);
  };

  const handleMediaSelect = (details: MediaDetails) => {
    const options = { shouldValidate: true, shouldDirty: true };

    form.setValue("title", details.title, options);
    form.setValue(
      "releaseYear",
      details.releaseYear?.toString() ?? "",
      options,
    );
    form.setValue("creator", details.creator ?? "", options);
    form.setValue("imageUrl", details.imageUrl ?? "", options);
    form.setValue("url", details.url ?? "", options);
    form.setValue("descriptionMd", details.descriptionMd ?? "", options);
    form.setValue("externalSource", details.externalSource, options);
    form.setValue("externalId", details.externalId, options);
  };

  const handleClearAutofill = () => {
    (
      [
        "title",
        "releaseYear",
        "creator",
        "imageUrl",
        "url",
        "descriptionMd",
      ] as const
    ).forEach((name) => form.setValue(name, ""));

    form.setValue("externalSource", null);
    form.setValue("externalId", null);
  };

  const handleSubmit = async (values: RecommendationValues) => {
    const result = await upsertRecommendation(eventId, values);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success(isEditing ? "Rec updated." : "Rec submitted.");
    router.push(`/events/${eventId}`);
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    const result = await deleteRecommendation(eventId);

    setIsDeleting(false);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Rec deleted.");
    router.push(`/events/${eventId}`);
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel>Media type</FieldLabel>

          <ToggleGroup
            type="single"
            variant="outline"
            value={type}
            onValueChange={handleTypeChange}
            className="flex-wrap justify-start"
          >
            {mediaTypes.map((mediaType) => {
              const Icon = mediaTypeIcons[mediaType];

              return (
                <ToggleGroupItem key={mediaType} value={mediaType}>
                  <Icon />
                  {mediaTypeLabels[mediaType]}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </Field>

        {type !== "other" && (
          <Field>
            <FieldLabel>Search</FieldLabel>

            <MediaSearch type={type} onSelect={handleMediaSelect} />

            <FieldDescription>
              {externalSource ? (
                <>
                  Details filled in from {mediaSourceLabels[externalSource]}.{" "}
                  <button
                    type="button"
                    onClick={handleClearAutofill}
                    className="underline"
                  >
                    Clear
                  </button>
                </>
              ) : (
                "Can't find it? Skip the search and enter the details below."
              )}
            </FieldDescription>
          </Field>
        )}

        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="title">Title</FieldLabel>

              <Input {...field} id="title" aria-invalid={fieldState.invalid} />

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <Controller
            name="releaseYear"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="releaseYear">Year</FieldLabel>

                <Input
                  {...field}
                  id="releaseYear"
                  inputMode="numeric"
                  maxLength={4}
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="creator"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="creator">Creator</FieldLabel>

                <Input
                  {...field}
                  id="creator"
                  placeholder="Director, author, studio…"
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </div>

        <Controller
          name="imageUrl"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="imageUrl">Cover image URL</FieldLabel>

              <div className="flex items-start gap-3">
                <Input
                  {...field}
                  id="imageUrl"
                  type="url"
                  aria-invalid={fieldState.invalid}
                />

                {imageUrl && !fieldState.invalid && (
                  <MediaCover
                    src={imageUrl}
                    title={form.getValues("title")}
                    type={type}
                    className="w-12 shrink-0"
                  />
                )}
              </div>

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="url"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="url">Link</FieldLabel>

              <Input
                {...field}
                id="url"
                type="url"
                placeholder="https://"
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
                invalid={fieldState.invalid}
              />

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="recommendationReason"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="recommendationReason">
                Why are you recommending this?
              </FieldLabel>

              <Textarea
                {...field}
                id="recommendationReason"
                rows={4}
                aria-invalid={fieldState.invalid}
              />

              <FieldDescription>
                Shown to whoever draws this. Don&apos;t give away who you are!
              </FieldDescription>

              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="flex flex-wrap justify-between gap-2">
          <div>
            {isEditing && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive"
                  >
                    Delete
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete your rec?</AlertDialogTitle>

                    <AlertDialogDescription>
                      You&apos;ll need to submit a new one before names can be
                      drawn.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep it</AlertDialogCancel>

                    <AlertDialogAction
                      disabled={isDeleting}
                      onClick={handleDelete}
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          <div className="flex gap-2">
            <Button asChild type="button" variant="ghost">
              <Link href={`/events/${eventId}`}>Cancel</Link>
            </Button>

            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Spinner />}
              {isEditing ? "Save changes" : "Submit rec"}
            </Button>
          </div>
        </div>
      </FieldGroup>
    </form>
  );
};
