"use client";

import { CalendarIcon, XIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { formatDate } from "~/utils/dateUtils";

type DatePickerFieldProps = {
  id: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder: string;
};

export const DatePickerField = ({
  id,
  value,
  onChange,
  placeholder,
}: DatePickerFieldProps) => (
  <div className="flex gap-2">
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="flex-1 justify-start font-normal"
        >
          <CalendarIcon />

          {value ? (
            formatDate(value)
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value ?? undefined}
          onSelect={(date) => onChange(date ?? null)}
        />
      </PopoverContent>
    </Popover>

    {value && (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onChange(null)}
      >
        <XIcon />

        <span className="sr-only">Clear date</span>
      </Button>
    )}
  </div>
);
