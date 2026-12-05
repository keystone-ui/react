"use client";

import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import { cn } from "@keystoneui/react/utils";
import { GalleryVerticalEnd } from "lucide-react";

function SignupForm({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>
            Enter your email below to create your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Full Name</FieldLabel>
                <Input
                  autoComplete="name"
                  enterKeyHint="next"
                  id="name"
                  placeholder="John Doe"
                  required
                  type="text"
                />
              </Field>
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
                {/* Side by side while each field gets 8rem; stacked when a
                    narrow phone or large text leaves less. */}
                <Field className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-4">
                  <Field>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <Input
                      autoComplete="new-password"
                      enterKeyHint="next"
                      id="password"
                      required
                      type="password"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">
                      Confirm Password
                    </FieldLabel>
                    <Input
                      autoComplete="new-password"
                      enterKeyHint="done"
                      id="confirm-password"
                      required
                      type="password"
                    />
                  </Field>
                </Field>
                <FieldDescription>
                  Must be at least 8 characters long.
                </FieldDescription>
              </Field>
              <Field className="gap-3">
                {/* A label that outgrows its button (200% text on a phone,
                    a longer translation) wraps instead of being cut off. */}
                <Button
                  className="wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) whitespace-normal px-2 text-center"
                  type="submit"
                >
                  Create Account
                </Button>
                <FieldDescription className="text-center">
                  Already have an account?{" "}
                  {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
                  <a className="underline underline-offset-4" href="#">
                    Sign in
                  </a>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center">
        By clicking continue, you agree to our{" "}
        {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
        <a className="underline underline-offset-4" href="#">
          Terms of Service
        </a>{" "}
        and {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
        <a className="underline underline-offset-4" href="#">
          Privacy Policy
        </a>
        .
      </FieldDescription>
    </div>
  );
}

export default function Signup03() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        {/* biome-ignore lint/a11y/useValidAnchor: demo placeholder link */}
        <a className="flex items-center gap-2 self-center font-medium" href="#">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GalleryVerticalEnd className="size-4" />
          </div>
          Acme Inc.
        </a>
        <SignupForm />
      </div>
    </div>
  );
}
