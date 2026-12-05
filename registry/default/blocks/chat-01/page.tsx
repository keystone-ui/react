import { ChatScreen } from "@/components/chat-screen";

export default function Page() {
  return (
    // The screen's visible height, which follows the browser's toolbars as
    // they show and hide, so the prompt stays on the bottom edge. With
    // `interactive-widget=resizes-content` in the viewport tag, Chrome on
    // Android also shrinks it for the keyboard.
    <div className="h-dvh">
      <ChatScreen />
    </div>
  );
}
