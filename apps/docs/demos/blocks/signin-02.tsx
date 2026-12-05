"use client";

import { Button } from "@keystoneui/react/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import { cn } from "@keystoneui/react/utils";
import { GalleryVerticalEnd } from "lucide-react";

function SignInForm({ className, ...props }: React.ComponentProps<"form">) {
  return (
    <form className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="wrap-anywhere font-bold text-2xl">
            Sign in to your account
          </h1>
          <p className="text-balance text-muted-foreground text-sm">
            Enter your email below to sign in to your account
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            autoComplete="email"
            enterKeyHint="next"
            id="email"
            placeholder="m@example.com"
            required
            type="email"
          />
        </Field>
        <Field>
          {/* The link moves under the label when both don't fit a line
              (large text on a phone, a longer translation). */}
          <div className="flex flex-wrap items-center gap-x-2">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <a
              className="wrap-anywhere ml-auto text-sm underline-offset-4 hover:underline active:underline"
              // biome-ignore lint/a11y/useValidAnchor: demo placeholder link
              href="#"
            >
              Forgot your password?
            </a>
          </div>
          <Input
            autoComplete="current-password"
            enterKeyHint="go"
            id="password"
            required
            type="password"
          />
        </Field>
        <Field>
          {/* A label that outgrows its button (200% text on a phone, a
              longer translation) wraps instead of being cut off. */}
          <Button
            className="wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) whitespace-normal px-2 text-center"
            type="submit"
          >
            Sign in
          </Button>
        </Field>
        {/* The separator grows with its text when that wraps. */}
        <FieldSeparator className="*:data-[slot=field-separator-content]:wrap-anywhere h-auto">
          Or continue with
        </FieldSeparator>
        <Field className="gap-3">
          <Button
            className="wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) whitespace-normal px-2 text-center"
            type="button"
            variant="outline"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
                fill="currentColor"
              />
            </svg>
            Sign in with GitHub
          </Button>
          <FieldDescription className="text-center">
            Don&apos;t have an account?{" "}
            {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
            <a className="underline underline-offset-4" href="#">
              Sign up
            </a>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  );
}

export default function Signin02() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
          <a className="flex items-center gap-2 font-medium" href="#">
            <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GalleryVerticalEnd className="size-4" />
            </div>
            Acme Inc.
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">
            <SignInForm />
          </div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        {/* biome-ignore lint/performance/noImgElement: demo block */}
        <img
          alt="Cover"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
          height={800}
          src="https://images.unsplash.com/photo-1555421689-d68471e189f2?w=1200&q=80"
          width={1200}
        />
      </div>
    </div>
  );
}
