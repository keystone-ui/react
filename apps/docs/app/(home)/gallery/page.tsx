import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { IntentLink as Link } from "@/components/intent-link";

export const metadata: Metadata = {
  title: "Component Gallery",
  description: "Browse all 50+ Keystone UI components.",
  alternates: { canonical: "/gallery" },
  openGraph: { url: "/gallery" },
};

const categories = [
  {
    title: "Form Controls",
    components: [
      {
        name: "Button",
        slug: "button",
        description: "Versatile button with 6 variants and 8 sizes",
      },
      {
        name: "Input",
        slug: "input",
        description: "Text input with focus and validation states",
      },
      {
        name: "Textarea",
        slug: "textarea",
        description: "Multi-line text input field",
      },
      {
        name: "Select",
        slug: "select",
        description: "Dropdown select with search and groups",
      },
      {
        name: "Combobox",
        slug: "combobox",
        description: "Searchable dropdown with autocomplete",
      },
      {
        name: "Emoji Picker",
        slug: "emoji-picker",
        description: "Searchable emoji grid with categories",
      },
      {
        name: "Color Picker",
        slug: "color-picker",
        description: "Swatches and a custom color picker for a label",
      },
      {
        name: "Sortable List",
        slug: "sortable-list",
        description: "Reorder a list by dragging a handle or with the keyboard",
      },
      {
        name: "Icon Picker",
        slug: "icon-picker",
        description: "Emoji or coloured icon for a page or view",
      },
      {
        name: "Checkbox",
        slug: "checkbox",
        description: "Toggleable boolean input",
      },
      {
        name: "Radio Group",
        slug: "radio-group",
        description: "Single selection from a group",
      },
      {
        name: "Segmented Control",
        slug: "segmented-control",
        description: "Choose one value from a row of short options",
      },
      {
        name: "Switch",
        slug: "switch",
        description: "Toggle switch for on/off states",
      },
      {
        name: "Slider",
        slug: "slider",
        description: "Range slider input control",
      },
      {
        name: "Date Input",
        slug: "date-input",
        description: "Date picker input field",
      },
      {
        name: "Input OTP",
        slug: "input-otp",
        description: "One-time password digit input",
      },
      {
        name: "Native Select",
        slug: "native-select",
        description: "Browser-native select dropdown",
      },
      {
        name: "Input Group",
        slug: "input-group",
        description: "Input with attached buttons or icons",
      },
      {
        name: "Field",
        slug: "field",
        description: "Form field with label, description, error",
      },
      {
        name: "File Upload",
        slug: "file-upload",
        description: "Choose, drop and list files",
      },
      {
        name: "Form",
        slug: "form",
        description: "Form with validation integration",
      },
      {
        name: "Label",
        slug: "label",
        description: "Accessible form label",
      },
    ],
  },
  {
    title: "Layout",
    components: [
      {
        name: "Card",
        slug: "card",
        description: "Content container with sections",
      },
      {
        name: "Separator",
        slug: "separator",
        description: "Visual divider between content",
      },
      {
        name: "Resizable",
        slug: "resizable",
        description: "Resizable panel layout",
      },
      {
        name: "Aspect Ratio",
        slug: "aspect-ratio",
        description: "Maintain width-to-height ratio",
      },
      {
        name: "Description List",
        slug: "description-list",
        description: "Term-description metadata pairs",
      },
      {
        name: "Empty",
        slug: "empty",
        description: "Empty state placeholder",
      },
    ],
  },
  {
    title: "Navigation",
    components: [
      {
        name: "Tabs",
        slug: "tabs",
        description: "Tabbed content navigation",
      },
      {
        name: "Breadcrumb",
        slug: "breadcrumb",
        description: "Navigation trail",
      },
      {
        name: "Pagination",
        slug: "pagination",
        description: "Page navigation controls",
      },
      {
        name: "Stepper",
        slug: "stepper",
        description: "Multi-step progress indicator",
      },
      {
        name: "Reel",
        slug: "reel",
        description: "Sideways-scrolling row of links or chips",
      },
    ],
  },
  {
    title: "Feedback",
    components: [
      {
        name: "Alert",
        slug: "alert",
        description: "Informational alert messages",
      },
      {
        name: "Badge",
        slug: "badge",
        description: "Status indicators and counts",
      },
      {
        name: "Progress",
        slug: "progress",
        description: "Linear progress bar",
      },
      {
        name: "Circular Progress",
        slug: "circular-progress",
        description: "Circular progress indicator",
      },
      {
        name: "Spinner",
        slug: "spinner",
        description: "Loading animation",
      },
      {
        name: "Skeleton",
        slug: "skeleton",
        description: "Content loading placeholder",
      },
      {
        name: "Toast",
        slug: "toast",
        description: "Temporary notifications",
      },
    ],
  },
  {
    title: "Overlays",
    components: [
      {
        name: "Modal",
        slug: "modal",
        description: "Dialog overlay for focused interactions",
      },
      {
        name: "Alert Dialog",
        slug: "alert-dialog",
        description: "Confirmation for destructive actions",
      },
      {
        name: "Drawer",
        slug: "drawer",
        description: "Slide-out panel from screen edges",
      },
      {
        name: "Popover",
        slug: "popover",
        description: "Floating content anchored to a trigger",
      },
      {
        name: "Dropdown Menu",
        slug: "dropdown-menu",
        description: "Contextual menu with items",
      },
      {
        name: "Tooltip",
        slug: "tooltip",
        description: "Hover descriptive text",
      },
    ],
  },
  {
    title: "Data Display",
    components: [
      {
        name: "Accordion",
        slug: "accordion",
        description: "Expandable content sections",
      },
      {
        name: "Collapsible",
        slug: "collapsible",
        description: "Single expandable section",
      },
      {
        name: "Table",
        slug: "table",
        description: "Data table with rows and columns",
      },
      {
        name: "Avatar",
        slug: "avatar",
        description: "User avatar with fallback",
      },
      {
        name: "Tag",
        slug: "tag",
        description: "Removable label element",
      },
      {
        name: "Tag Group",
        slug: "tag-group",
        description: "Group of tags",
      },
      {
        name: "Timeline",
        slug: "timeline",
        description: "Activity feed or history with a connecting line",
      },
      {
        name: "Carousel",
        slug: "carousel",
        description: "Scrollable content carousel",
      },
      {
        name: "Calendar",
        slug: "calendar",
        description: "Date calendar picker",
      },
      {
        name: "Rolling Number",
        slug: "rolling-number",
        description: "Formatted number whose changed digits roll",
      },
      {
        name: "Countdown",
        slug: "countdown",
        description: "Time left until a deadline, compact or labelled",
      },
      {
        name: "Relative Time",
        slug: "relative-time",
        description: "How long ago something happened, kept up to date",
      },
    ],
  },
  {
    title: "Actions",
    components: [
      {
        name: "Button Group",
        slug: "button-group",
        description: "Group of related buttons",
      },
      {
        name: "Toggle",
        slug: "toggle",
        description: "Two-state toggle button",
      },
      {
        name: "Toggle Group",
        slug: "toggle-group",
        description: "Group of toggle buttons",
      },
      {
        name: "Filter Chips",
        slug: "filter-chips",
        description: "Single-choice filter row with result counts",
      },
      {
        name: "Filter Menu",
        slug: "filter-menu",
        description: "Search fields and edit applied filters",
      },
      {
        name: "View Switcher",
        slug: "view-switcher",
        description: "Switch between saved views with result counts",
      },
    ],
  },
  {
    title: "Utilities",
    components: [
      {
        name: "Kbd",
        slug: "kbd",
        description: "Keyboard shortcut display",
      },
      {
        name: "Item",
        slug: "item",
        description: "Generic list item primitive",
      },
    ],
  },
];

export default function GalleryPage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-16">
      <h1 className="mb-2 font-bold text-4xl tracking-tight">
        Component Gallery
      </h1>
      <p className="mb-12 text-lg text-muted-foreground">
        Browse all 50+ Keystone UI components organized by category.
      </p>

      <div className="space-y-16">
        {categories.map((category) => (
          <section key={category.title}>
            <h2 className="mb-6 font-semibold text-xl">{category.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.components.map((component) => (
                <Link
                  className="group flex flex-col rounded-lg border border-border/50 bg-card p-4 transition-[border-color,background-color] duration-(--duration-fast) ease-(--ease-ks-out) hover:border-border hover:bg-accent/30"
                  href={`/docs/components/${component.slug}`}
                  key={component.slug}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 font-medium text-sm">
                      {component.name}
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) ease-(--ease-ks-out) group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-1 text-muted-foreground text-xs">
                    {component.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
