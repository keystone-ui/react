import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AvatarCutoutFixture } from "./fixture";

/**
 * Test-only: avatar groups and badges on a surface that is not the page
 * background, so e2e/avatar-cutout.spec.ts can check that the gaps show the
 * surface. Rendered only by a build made with EXPOSE_TESTING_API=1 (the e2e
 * build); every other build answers 404, so the fixture is never a public
 * page.
 */

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AvatarCutoutPage() {
  if (process.env.EXPOSE_TESTING_API !== "1") {
    notFound();
  }
  return <AvatarCutoutFixture />;
}
