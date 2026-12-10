import { act, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "./slider";

// jsdom has no layout, so every element measures 0x0. Edge thumb alignment
// measures the control and thumb, so give them browser-like sizes: a 200px
// control and a 20px thumb.
const CONTROL_WIDTH = 200;
const THUMB_WIDTH = 20;

beforeAll(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const isThumb = this.getAttribute("data-slot") === "slider-thumb";
      const width = isThumb ? THUMB_WIDTH : CONTROL_WIDTH;
      const height = isThumb ? 13 : 20;
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: width,
        bottom: height,
        width,
        height,
        toJSON: () => ({}),
      } as DOMRect;
    }
  );
});

afterAll(() => {
  vi.restoreAllMocks();
});

// =============================================================================
// Slider
// =============================================================================
describe("Slider", () => {
  it("renders with all parts", async () => {
    render(
      <Slider defaultValue={[50]}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    expect(await screen.findByRole("slider")).toBeInTheDocument();
  });

  it("has data-slot attributes", async () => {
    render(
      <Slider data-testid="slider-root" defaultValue={[50]}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    expect(screen.getByTestId("slider-root")).toHaveAttribute(
      "data-slot",
      "slider"
    );
  });

  it("renders with the correct default value", async () => {
    render(
      <Slider defaultValue={[75]}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    const thumb = await screen.findByRole("slider");
    expect(thumb).toHaveAttribute("aria-valuenow", "75");
  });

  it("respects min and max props", async () => {
    render(
      <Slider defaultValue={[5]} max={10} min={0}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    const thumb = await screen.findByRole("slider");
    expect(thumb).toHaveAttribute("aria-valuenow", "5");
  });

  it("respects disabled prop", async () => {
    render(
      <Slider data-testid="disabled-slider" defaultValue={[50]} disabled>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    const root = screen.getByTestId("disabled-slider");
    expect(root).toHaveAttribute("data-disabled", "");
  });

  it("applies custom className to root", async () => {
    render(
      <Slider
        className="custom-slider"
        data-testid="slider-root"
        defaultValue={[50]}
      >
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    expect(screen.getByTestId("slider-root")).toHaveClass("custom-slider");
  });

  it("renders SliderValue component", async () => {
    render(
      <Slider defaultValue={[50]}>
        <SliderValue data-testid="slider-value" />
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    expect(screen.getByTestId("slider-value")).toBeInTheDocument();
    expect(screen.getByTestId("slider-value")).toHaveAttribute(
      "data-slot",
      "slider-value"
    );
  });

  it("renders range slider with two thumbs", async () => {
    render(
      <Slider defaultValue={[25, 75]}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb />
            <SliderThumb />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );

    const thumbs = await screen.findAllByRole("slider");
    expect(thumbs).toHaveLength(2);
    expect(thumbs[0]).toHaveAttribute("aria-valuenow", "25");
    expect(thumbs[1]).toHaveAttribute("aria-valuenow", "75");
  });
});

// =============================================================================
// Thumb alignment (regression: thumb overflowed the track at 100%)
// =============================================================================
describe("Slider thumb alignment", () => {
  async function renderAt(
    value: number,
    props: { thumbAlignment?: "center" } = {}
  ) {
    render(
      <Slider defaultValue={[value]} {...props}>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb data-testid="thumb" />
          </SliderTrack>
        </SliderControl>
      </Slider>
    );
    // Base UI measures the edge position in a queued layout pass.
    await act(async () => {
      await Promise.resolve();
    });
    return screen.getByTestId("thumb");
  }

  it("keeps the thumb inside the control at max", async () => {
    const thumb = await renderAt(100);
    // Centre sits half a thumb in from the end: (200 - 10) / 200 = 95%,
    // so the thumb's right edge lands exactly on the control's edge.
    expect(thumb.style.insetInlineStart).toBe("var(--position)");
    expect(thumb.style.getPropertyValue("--position")).toBe("95%");
  });

  it("keeps the thumb inside the control at min", async () => {
    const thumb = await renderAt(0);
    expect(thumb.style.getPropertyValue("--position")).toBe("5%");
  });

  it("still lets a caller opt back into centre alignment", async () => {
    const thumb = await renderAt(100, { thumbAlignment: "center" });
    expect(thumb.style.insetInlineStart).toBe("100%");
  });
});
