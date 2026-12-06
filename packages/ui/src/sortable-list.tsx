"use client";

import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis,
} from "@dnd-kit/modifiers";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical as GripVerticalIcon } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
} from "react";

import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

type SortableBinding = Pick<
  ReturnType<typeof useSortable>,
  "attributes" | "listeners" | "setActivatorNodeRef"
> & { disabled: boolean };

const SortableItemContext = createContext<SortableBinding | null>(null);

/** The list's own `disabled`, which every handle reads. */
const SortableListDisabledContext = createContext(false);

function useSortableItem(): SortableBinding {
  const context = useContext(SortableItemContext);
  if (!context) {
    throw new Error("SortableHandle must be used inside a SortableItem.");
  }
  return context;
}

// ---------------------------------------------------------------------------
// SortableList
// ---------------------------------------------------------------------------

interface SortableListProps
  extends Omit<ComponentProps<"ul">, "onChange" | "defaultValue"> {
  /** Turns reordering off; the items stay in place and the handles disable. */
  disabled?: boolean;
  /**
   * The name of an item, read out while it moves ("Picked up Won").
   * Without it, items are announced by their position.
   */
  getItemLabel?: (id: string) => string;
  /** Called with the ids in their new order after a drag or a keyboard move. */
  onValueChange: (value: string[]) => void;
  /** The items' ids, in order. Controlled: render the items in this order. */
  value: readonly string[];
}

/**
 * A vertical list whose items can be reordered with a pointer, by dragging an
 * item's handle, or with the keyboard: focus a handle, press Space to pick it
 * up, the arrow keys to move it, and Space to drop it (Escape puts it back).
 * Each move is announced to screen readers.
 */
function SortableList({
  value,
  onValueChange,
  getItemLabel,
  disabled = false,
  className,
  children,
  ...props
}: SortableListProps) {
  // A stable id keeps dnd-kit's generated aria-describedby ids the same on
  // the server and the client.
  const id = useId();
  const sensors = useSensors(
    // A few pixels of travel before a drag starts, so a click on the handle
    // stays a click.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const ids = value as string[];
  const name = useCallback(
    (itemId: UniqueIdentifier) => {
      const key = String(itemId);
      return getItemLabel?.(key) ?? `Item ${ids.indexOf(key) + 1}`;
    },
    [getItemLabel, ids]
  );
  const position = useCallback(
    (itemId: UniqueIdentifier | undefined) =>
      itemId === undefined ? 0 : ids.indexOf(String(itemId)) + 1,
    [ids]
  );

  const announcements = useMemo<Announcements>(
    () => ({
      onDragStart: ({ active }) =>
        `Picked up ${name(active.id)}, position ${position(active.id)} of ${ids.length}.`,
      onDragOver: ({ active, over }) =>
        over
          ? `${name(active.id)} moved to position ${position(over.id)} of ${ids.length}.`
          : `${name(active.id)} is outside the list.`,
      onDragEnd: ({ active, over }) =>
        over
          ? `${name(active.id)} dropped at position ${position(over.id)} of ${ids.length}.`
          : `${name(active.id)} dropped back in place.`,
      onDragCancel: ({ active }) =>
        `Moving ${name(active.id)} was cancelled. It is back at position ${position(active.id)}.`,
    }),
    [ids.length, name, position]
  );

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) {
        return;
      }
      const from = ids.indexOf(String(active.id));
      const to = ids.indexOf(String(over.id));
      if (from === -1 || to === -1) {
        return;
      }
      onValueChange(arrayMove(ids, from, to));
    },
    [ids, onValueChange]
  );

  return (
    <DndContext
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To pick up an item, press Space or Enter. Use the arrow keys to move it, Space or Enter to drop it, or Escape to cancel.",
        },
      }}
      // The item whose centre is nearest wins. The default (largest overlap)
      // can match two neighbours at once with rows that touch, so one arrow
      // key press skipped a place.
      collisionDetection={closestCenter}
      id={id}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext
        disabled={disabled}
        items={ids}
        strategy={verticalListSortingStrategy}
      >
        <SortableListDisabledContext.Provider value={disabled}>
          <ul
            className={cn("relative flex flex-col", className)}
            data-disabled={disabled ? "" : undefined}
            data-slot="sortable-list"
            {...props}
          >
            {children}
          </ul>
        </SortableListDisabledContext.Provider>
      </SortableContext>
    </DndContext>
  );
}

// ---------------------------------------------------------------------------
// SortableItem
// ---------------------------------------------------------------------------

interface SortableItemProps extends ComponentProps<"li"> {
  /** The item's id, one of the list's `value`. */
  id: string;
}

/**
 * One item. It moves as a whole; only its `SortableHandle` starts a drag, so
 * buttons and inputs inside the item keep working.
 *
 * dnd-kit's own transition is off: the item animates its inline transform
 * with a transition class on the duration tokens instead, so the
 * reduced-motion rule in base.css stops it like every other transition. The
 * transition runs only while a drag is under way. On a drop the new order
 * renders in the same frame as the transforms clear, so the items are
 * already where they belong; a transition then would throw each one back by
 * a row and slide it home. The item being dragged follows the pointer with
 * no transition at all.
 */
function SortableItem({
  id,
  className,
  style,
  children,
  ...props
}: SortableItemProps) {
  const {
    attributes,
    isDragging,
    isSorting,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
  } = useSortable({ id, transition: null });
  const disabled = useContext(SortableListDisabledContext);

  const binding = useMemo<SortableBinding>(
    () => ({
      attributes,
      disabled,
      listeners,
      setActivatorNodeRef,
    }),
    [attributes, disabled, listeners, setActivatorNodeRef]
  );

  return (
    <SortableItemContext.Provider value={binding}>
      <li
        className={cn(
          "relative transition-transform duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "not-data-sorting:transition-none data-dragging:z-10 data-dragging:transition-none",
          className
        )}
        data-dragging={isDragging ? "" : undefined}
        data-slot="sortable-item"
        data-sorting={isSorting ? "" : undefined}
        ref={setNodeRef}
        style={{ ...style, transform: CSS.Translate.toString(transform) }}
        {...props}
      >
        {children}
      </li>
    </SortableItemContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// SortableHandle
// ---------------------------------------------------------------------------

interface SortableHandleProps extends Omit<ComponentProps<"button">, "type"> {
  /** Names the handle, such as "Reorder Won". Required: the grip is an icon. */
  "aria-label": string;
}

/**
 * The grip that moves its item: drag it, or focus it and press Space. 24px,
 * the size of a row's other small actions.
 */
function SortableHandle({
  className,
  children,
  disabled: disabledProp,
  ...props
}: SortableHandleProps) {
  const { attributes, listeners, setActivatorNodeRef, disabled } =
    useSortableItem();
  const off = disabled || disabledProp;
  return (
    <button
      {...(off ? {} : attributes)}
      {...(off ? {} : listeners)}
      className={cn(
        // `touch-none` hands a finger on the grip to the drag instead of the
        // page scroll. `select-none` keeps a long press from selecting the
        // row, and the press paints the hover fill in place of the
        // browser's tap flash.
        "inline-flex size-6 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-sm text-muted-foreground outline-hidden [-webkit-tap-highlight-color:transparent]",
        "transition-[color,background-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:bg-muted active:text-foreground",
        "in-data-dragging:cursor-grabbing active:cursor-grabbing",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none",
        className
      )}
      data-slot="sortable-handle"
      disabled={off}
      ref={setActivatorNodeRef}
      type="button"
      {...props}
    >
      {children ?? <GripVerticalIcon aria-hidden="true" />}
    </button>
  );
}

export type { SortableHandleProps, SortableItemProps, SortableListProps };
export { SortableHandle, SortableItem, SortableList };
