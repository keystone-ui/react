"use client";

import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import { CreditCard, MapPin, Package, UserRound } from "lucide-react";

const suggestions = [
  { icon: Package, text: "Track my order" },
  { icon: CreditCard, text: "Refund a payment" },
  { icon: MapPin, text: "Change my address" },
  { icon: UserRound, text: "Talk to a person" },
];

export default function SuggestionsWithIcons() {
  return (
    <Suggestions className="max-w-md" onSelect={() => undefined}>
      {suggestions.map(({ icon: Icon, text }) => (
        <Suggestion key={text} suggestion={text}>
          <Icon aria-hidden="true" />
          {text}
        </Suggestion>
      ))}
    </Suggestions>
  );
}
