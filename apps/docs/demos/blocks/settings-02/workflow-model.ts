/**
 * Statuses and the sidebar: the stages a record moves through, why a record
 * is lost, and which pages the app's sidebar shows. No React, so the rules
 * are tested on their own.
 */

// ---------------------------------------------------------------------------
// Statuses
// ---------------------------------------------------------------------------

export const STAGE_TYPES = [
  { description: "Still in progress.", id: "open", label: "Open" },
  { description: "Closed and won.", id: "won", label: "Won" },
  { description: "Closed and lost.", id: "lost", label: "Lost" },
] as const;

export type StageType = (typeof STAGE_TYPES)[number]["id"];

export interface Stage {
  color: string;
  /** How many records are at this stage now. */
  count: number;
  id: string;
  name: string;
  type: StageType;
}

export function stageTypeLabel(type: StageType): string {
  return STAGE_TYPES.find((t) => t.id === type)?.label ?? type;
}

export function stageNameError(
  name: string,
  stages: readonly Pick<Stage, "id" | "name">[],
  editingId?: string
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return "Enter a name.";
  }
  if (trimmed.length > 32) {
    return "Use 32 characters or fewer.";
  }
  const taken = stages.find(
    (s) => s.id !== editingId && s.name.toLowerCase() === trimmed.toLowerCase()
  );
  return taken ? `There is already a stage called “${taken.name}”.` : null;
}

/**
 * Why a stage cannot go, or null. Every pipeline keeps at least one stage of
 * each type, so a record always has somewhere to start, win and lose.
 */
export function stageDeleteError(
  stage: Pick<Stage, "id" | "type">,
  stages: readonly Pick<Stage, "id" | "type">[]
): string | null {
  const sameType = stages.filter((s) => s.type === stage.type);
  if (sameType.length <= 1) {
    return `It is the only ${stageTypeLabel(stage.type).toLowerCase()} stage. Add another first.`;
  }
  return null;
}

/** Changing a stage's type is refused when it would leave a type empty. */
export function stageTypeChangeError(
  stage: Pick<Stage, "id" | "type">,
  next: StageType,
  stages: readonly Pick<Stage, "id" | "type">[]
): string | null {
  if (next === stage.type) {
    return null;
  }
  return stageDeleteError(stage, stages);
}

/** Deletes a stage, moving its records to another stage first. */
export function deleteStage(
  stages: readonly Stage[],
  id: string,
  moveTo: string | null
): Stage[] {
  const leaving = stages.find((s) => s.id === id);
  if (!leaving) {
    return [...stages];
  }
  return stages
    .filter((s) => s.id !== id)
    .map((s) =>
      s.id === moveTo && leaving.count > 0
        ? { ...s, count: s.count + leaving.count }
        : s
    );
}

export function lostReasonError(
  reason: string,
  reasons: readonly string[]
): string | null {
  const trimmed = reason.trim();
  if (!trimmed) {
    return "Enter a reason.";
  }
  if (trimmed.length > 48) {
    return "Use 48 characters or fewer.";
  }
  const taken = reasons.find((r) => r.toLowerCase() === trimmed.toLowerCase());
  return taken ? `“${taken}” is already on the list.` : null;
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

export interface SidebarItem {
  id: string;
  label: string;
  /** A page the sidebar always shows, such as Home. */
  required?: boolean;
}

export interface SidebarSettings {
  hidden: string[];
  order: string[];
}

/** The pages the sidebar shows, in order. */
export function visibleSidebarItems(
  items: readonly SidebarItem[],
  settings: SidebarSettings
): SidebarItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return settings.order
    .map((id) => byId.get(id))
    .filter(
      (item): item is SidebarItem =>
        item !== undefined &&
        (item.required === true || !settings.hidden.includes(item.id))
    );
}

/** Shows or hides a page; a required page stays shown. */
export function setSidebarItemShown(
  items: readonly SidebarItem[],
  settings: SidebarSettings,
  id: string,
  shown: boolean
): SidebarSettings {
  if (items.find((i) => i.id === id)?.required) {
    return settings;
  }
  const hidden = settings.hidden.filter((h) => h !== id);
  return { ...settings, hidden: shown ? hidden : [...hidden, id] };
}

export function sidebarIsDefault(
  settings: SidebarSettings,
  defaults: SidebarSettings
): boolean {
  return (
    settings.order.join() === defaults.order.join() &&
    [...settings.hidden].sort().join() === [...defaults.hidden].sort().join()
  );
}
