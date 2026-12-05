"use client";

import { CopyButton } from "@keystoneui/react/copy-button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@keystoneui/react/input-group";
import { Eye as EyeIcon, EyeOff as EyeOffIcon } from "lucide-react";
import { useState } from "react";

import { maskSecret } from "./billing-model";

/**
 * A secret shown masked, with Reveal and Copy. Copy always copies the real
 * value, so nobody has to reveal a key to use it. Pass `revealed` for the one
 * moment a new key is shown in full.
 */
export function SecretField({
  id,
  label,
  revealed = false,
  value,
}: {
  id?: string;
  /** Names the field for screen readers, such as "API key". */
  label: string;
  revealed?: boolean;
  value: string;
}) {
  const [show, setShow] = useState(revealed);
  return (
    <InputGroup data-slot="secret-field" size="sm">
      {/* The input's own size: 14px under a mouse, 16px on touch, so iOS
          never zooms the page when the field takes focus. A `text-xs`
          here only ever applied on touch, where it brought the zoom back. */}
      <InputGroupInput
        aria-label={label}
        className="font-mono"
        id={id}
        onFocus={(event) => event.currentTarget.select()}
        readOnly
        spellCheck={false}
        value={show ? value : maskSecret(value)}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label={show ? `Hide ${label}` : `Reveal ${label}`}
          aria-pressed={show}
          onClick={() => setShow((s) => !s)}
          size="icon-xs"
        >
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
        <CopyButton aria-label={`Copy ${label}`} size="icon-xs" value={value} />
      </InputGroupAddon>
    </InputGroup>
  );
}
