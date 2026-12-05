import { LeadsView } from "@/components/leads-view";

export default function Page() {
  return (
    // The screen's visible height, which follows the browser's toolbars as
    // they show and hide; the table scrolls inside it.
    <div className="h-dvh">
      <LeadsView />
    </div>
  );
}
