import { SettingsShell } from "@/components/settings-shell";

export default function Page() {
  return (
    // The screen's visible height, which follows the browser's toolbars as
    // they show and hide; the settings pane scrolls inside it.
    <div className="h-dvh">
      <SettingsShell />
    </div>
  );
}
