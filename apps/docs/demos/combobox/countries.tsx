"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@keystoneui/react/combobox";
import { InputGroupAddon } from "@keystoneui/react/input-group";
import { useState } from "react";

const countries = [
  { code: "us", label: "United States", flag: "🇺🇸" },
  { code: "gb", label: "United Kingdom", flag: "🇬🇧" },
  { code: "de", label: "Germany", flag: "🇩🇪" },
  { code: "fr", label: "France", flag: "🇫🇷" },
  { code: "jp", label: "Japan", flag: "🇯🇵" },
  { code: "ca", label: "Canada", flag: "🇨🇦" },
  { code: "au", label: "Australia", flag: "🇦🇺" },
  { code: "br", label: "Brazil", flag: "🇧🇷" },
  { code: "in", label: "India", flag: "🇮🇳" },
  { code: "kr", label: "South Korea", flag: "🇰🇷" },
];

export default function ComboboxCountries() {
  const [selected, setSelected] = useState<(typeof countries)[number] | null>(
    null
  );
  const [query, setQuery] = useState("");
  // The flag belongs to the chosen country, so it hides while the field
  // holds a search for something else.
  const showFlag = selected !== null && query === selected.label;

  return (
    <Combobox
      items={countries}
      itemToStringValue={(country: (typeof countries)[number]) => country.label}
      onInputValueChange={setQuery}
      onValueChange={setSelected}
      value={selected}
    >
      <ComboboxInput className="w-64" placeholder="Search countries...">
        {/* The chosen country keeps its flag, as it shows in the list. */}
        {showFlag ? (
          <InputGroupAddon align="inline-start">
            <span aria-hidden="true" className="text-base">
              {selected.flag}
            </span>
          </InputGroupAddon>
        ) : null}
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty>No countries found.</ComboboxEmpty>
        <ComboboxList>
          {(country) => (
            <ComboboxItem key={country.code} value={country}>
              <span aria-hidden="true" className="text-base">
                {country.flag}
              </span>
              <span>{country.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
