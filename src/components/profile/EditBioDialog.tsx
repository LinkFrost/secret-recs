"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PencilIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { updateBio } from "~/server/users/actions";
import { BIO_MAX_LENGTH, bioSchema, type BioValues } from "~/utils/userUtils";

export const EditBioDialog = ({ bio }: { bio: string | null }) => {
  const router = useRouter();

  const [open, setOpen] = useState(false);

  const form = useForm<BioValues>({
    resolver: zodResolver(bioSchema),
    defaultValues: { bio: bio ?? "" },
  });

  const currentBio = useWatch({ control: form.control, name: "bio" });

  const handleSubmit = async (values: BioValues) => {
    const result = await updateBio(values);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Bio updated.");
    setOpen(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <PencilIcon />
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit your bio</DialogTitle>

          <DialogDescription>
            Your name and photo come from your Google account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <Controller
            name="bio"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="bio">Bio</FieldLabel>

                <Textarea
                  {...field}
                  id="bio"
                  rows={4}
                  aria-invalid={fieldState.invalid}
                />

                <p className="text-right text-xs text-muted-foreground">
                  {currentBio.length}/{BIO_MAX_LENGTH}
                </p>

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <DialogFooter className="pt-4">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>

            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting && <Spinner />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
