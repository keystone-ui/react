/**
 * What arrives late in a prerendered page, read from the production build
 * (`apps/docs/.next`). Runs in the `built` vitest project only.
 *
 * React streams a Suspense boundary's fallback first (`<!--$?-->` and a
 * `<template id="B:n">`) and swaps the content in later with an inline
 * `$RC("B:n", …)` once it has arrived, or leaves it to the client with
 * `$RX("B:n", …)`. A docs page is one such boundary, whose skeleton is drawn
 * to match the page. Anything else that streams in is a placeholder the
 * reader sees replaced: date-picker and date-input demos used to sit behind
 * a 288px placeholder that their own markup replaced a moment later at
 * another height, and the changelog header arrived after a megabyte of
 * release notes, pushing them all down.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { isClientOnlyDemo } from "../lib/client-only-demos";

const APP_DIR = join(import.meta.dirname, "..", ".next", "server", "app");

const PENDING = /<!--\$\?-->/g;
// `$RR` is `$RC` for a boundary that waits on a stylesheet.
const COMPLETED = /\$R[CR]\("(B:\d+)"/g;
const CLIENT_RENDERED = /\$RX\("(B:\d+)"/g;
const PLACEHOLDER = /data-demo-placeholder="([^"]+)"/;

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      return htmlFiles(path);
    }
    // `[[...slug]].html` is the route's fallback shell, not a page.
    return entry.endsWith(".html") && !entry.startsWith("[") ? [path] : [];
  });
}

function boundaries(html: string) {
  return {
    pending: html.match(PENDING)?.length ?? 0,
    completed: [...html.matchAll(COMPLETED)].map((m) => m[1]),
    clientRendered: [...html.matchAll(CLIENT_RENDERED)].map((m) => m[1]),
  };
}

/** The demo whose placeholder is boundary `id`'s fallback, if any. */
function placeholderDemo(html: string, id: string) {
  const fallback = html.slice(
    html.indexOf(`<template id="${id}"></template>`),
    html.indexOf("<!--/$-->", html.indexOf(`<template id="${id}"></template>`))
  );
  return fallback.match(PLACEHOLDER)?.[1];
}

describe("prerendered docs pages", () => {
  const pages = htmlFiles(join(APP_DIR, "docs"));

  it("are all here", () => {
    expect(pages.length).toBeGreaterThan(150);
  });

  it("stream in nothing but the page itself", () => {
    const offenders = pages
      .map((path) => {
        const html = readFileSync(path, "utf-8");
        const { completed, pending, clientRendered } = boundaries(html);
        return {
          page: relative(APP_DIR, path),
          completed: completed.length,
          unresolved: pending - completed.length - clientRendered.length,
        };
      })
      .filter((page) => page.completed !== 1 || page.unresolved !== 0);
    expect(offenders).toEqual([]);
  });

  it("leave nothing to the client but a calendar demo's placeholder", () => {
    const html = readFileSync(
      join(APP_DIR, "docs", "components", "calendar.html"),
      "utf-8"
    );
    const demos = boundaries(html).clientRendered.map((id) =>
      placeholderDemo(html, id)
    );
    expect(demos.length).toBe(7);
    for (const demo of demos) {
      expect(demo && isClientOnlyDemo(demo), String(demo)).toBe(true);
    }

    for (const path of pages) {
      const page = readFileSync(path, "utf-8");
      for (const id of boundaries(page).clientRendered) {
        const demo = placeholderDemo(page, id);
        expect(
          demo !== undefined && isClientOnlyDemo(demo),
          `${relative(APP_DIR, path)} leaves ${id} to the client`
        ).toBe(true);
      }
    }
  });
});

describe("prerendered site pages", () => {
  it.each([
    "index.html",
    "changelog.html",
    "gallery.html",
    "blocks.html",
    "blog.html",
  ])("%s streams nothing in", (file) => {
    const html = readFileSync(join(APP_DIR, file), "utf-8");
    expect(boundaries(html).pending).toBe(0);
  });
});
