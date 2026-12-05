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

function SignInForm({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={className} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Sign in to your account</CardTitle>
          <CardDescription>
            Enter your email below to sign in to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form>
            <FieldGroup>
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
                {/* The link moves under the label when both don't fit a
                    line (large text on a phone, a longer translation). */}
                <div className="flex flex-wrap items-center gap-x-2">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <a
                    className="wrap-anywhere ml-auto inline-block text-sm underline-offset-4 hover:underline active:underline"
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
              <Field className="gap-3">
                {/* A label that outgrows its button (200% text on a phone, a
                    longer translation) wraps instead of being cut off. */}
                <Button
                  className="wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) whitespace-normal px-2 text-center"
                  type="submit"
                >
                  Sign in
                </Button>
                <Button
                  className="wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) whitespace-normal px-2 text-center"
                  type="button"
                  variant="outline"
                >
                  Sign in with Google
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
        </CardContent>
      </Card>
    </div>
  );
}

export default function Signin01() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignInForm />
      </div>
    </div>
  );
}
