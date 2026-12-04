"use client";

import { Button } from "@keystoneui/react/button";
import { Calendar } from "@keystoneui/react/calendar";
import { Field, FieldGroup, FieldLabel } from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { format } from "date-fns";
import { ChevronDown as ChevronDownIcon } from "lucide-react";
import { useState } from "react";

export default function DatePickerWithTime() {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const label = date ? format(date, "PPP") : "Select date";

  return (
    // The date keeps 9rem beside the time, or the time wraps under it (a
    // phone at 200% text). A long date ends in an ellipsis before the
    // chevron, with the full date as a title. The popover clips and
    // scrolls its calendar itself, so it takes no overflow class.
    <FieldGroup className="max-w-xs flex-row flex-wrap">
      <Field className="min-w-36 flex-1">
        <FieldLabel htmlFor="date-time-picker">Date</FieldLabel>
        <Popover onOpenChange={setOpen} open={open}>
          <PopoverTrigger
            render={
              <Button
                className="justify-between font-normal"
                id="date-time-picker"
                variant="outline"
              >
                <span className="min-w-0 truncate" title={label}>
                  {label}
                </span>
                <ChevronDownIcon className="text-muted-foreground" />
              </Button>
            }
          />
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              captionLayout="dropdown"
              defaultMonth={date}
              mode="single"
              onSelect={(d) => {
                setDate(d);
                setOpen(false);
              }}
              selected={date}
            />
          </PopoverContent>
        </Popover>
      </Field>
      <Field className="w-32">
        <FieldLabel htmlFor="time-picker">Time</FieldLabel>
        <Input
          className="appearance-none bg-background [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
          defaultValue="10:30:00"
          id="time-picker"
          step="1"
          type="time"
        />
      </Field>
    </FieldGroup>
  );
}
