/**
 * A `showOnHover` menu action in the sidebar is hidden until its row is
 * hovered or focused. A touch screen never hovers, so hiding it there leaves
 * an invisible button a finger can still hit and nobody can find. It may
 * only hide where a hover can bring it back: the fine, hovering pointer that
 * base.css gates `hover:` on.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SidebarMenuAction } from "@/demos/blocks/admin-01/sidebar";

const HOVER_GATE = "[@media(hover:hover)_and_(pointer:fine)]:";
const CLASS = /class="([^"]*)"/;
const HIDES = /(?:^|:)opacity-0$/;

function classesOf(showOnHover: boolean): string[] {
  const html = renderToStaticMarkup(
    createElement(SidebarMenuAction, { showOnHover })
  );
  return (html.match(CLASS)?.[1] ?? "").split(" ");
}

describe("sidebar menu action, showOnHover", () => {
  it("hides only behind the hover gate", () => {
    const hiding = classesOf(true).filter((name) => HIDES.test(name));
    expect(hiding.length).toBeGreaterThan(0);
    for (const name of hiding) {
      expect(name).toContain(HOVER_GATE);
    }
  });

  it("is revealed by hovering or focusing its row", () => {
    const classes = classesOf(true);
    expect(classes).toContain("group-hover/menu-item:opacity-100");
    expect(classes).toContain("group-focus-within/menu-item:opacity-100");
  });

  it("is always visible without showOnHover", () => {
    expect(classesOf(false).some((name) => HIDES.test(name))).toBe(false);
  });
});
