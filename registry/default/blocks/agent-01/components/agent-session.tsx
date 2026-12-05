"use client";

import { ListChecksIcon, RotateCcwIcon } from "lucide-react";
import { useId } from "react";
import { AgentPlanSteps, agentPlanProgress } from "@/components/agent-plan";
import {
  AGENT_SESSION_START,
  AGENT_SESSION_TITLE,
  type AgentSessionState,
  agentCount,
} from "@/components/agent-session-data";
import {
  AgentEventMarker,
  AgentReplyTurn,
  AgentUserTurn,
} from "@/components/agent-turn";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@/components/ui/prompt-input";
import {
  type AgentActivity,
  useAgentSession,
} from "@/components/use-agent-session";

const AGENT_ACTIVITY_TEXT: Record<AgentActivity, string> = {
  working: "Working",
  "waiting-answers": "Waiting for your answers",
  "waiting-approval": "Waiting for your approval",
  done: "Done",
  idle: "Idle",
};

interface AgentSessionProps {
  /**
   * Where the session starts. Pass a saved session to resume it.
   * @default AGENT_SESSION_START
   */
  initialSession?: AgentSessionState;
}

/**
 * An agent at work: its turns show what it thought, ran, edited and read as
 * a trace, ask before a risky command, and ask questions when it needs a
 * decision. The plan sits beside the thread on wide screens and in a drawer
 * on phones.
 */
export function AgentSession({
  initialSession = AGENT_SESSION_START,
}: AgentSessionProps) {
  const agent = useAgentSession(initialSession);
  const { done, total } = agentPlanProgress(agent.session.plan);
  const planHeadingId = useId();

  return (
    <div className="flex h-full min-h-0 bg-background text-foreground">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* On a phone the title and status share the row with Plan and
            Restart, so each wraps onto a second line rather than cut: a
            touch screen never shows a `title` tooltip. Past two lines they
            cut, keeping the text as a title for a mouse. With large text,
            the buttons move under them rather than push past the edge. */}
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
          <div className="min-w-24 flex-1 basis-0">
            <h1
              className="wrap-anywhere line-clamp-2 font-medium text-sm"
              title={AGENT_SESSION_TITLE}
            >
              {AGENT_SESSION_TITLE}
            </h1>
            <p
              className="wrap-anywhere line-clamp-2 text-muted-foreground text-xs"
              title={AGENT_ACTIVITY_TEXT[agent.activity]}
            >
              {AGENT_ACTIVITY_TEXT[agent.activity]}
            </p>
          </div>
          <Drawer>
            <DrawerTrigger
              render={
                <Button className="lg:hidden" size="sm" variant="outline" />
              }
            >
              <ListChecksIcon aria-hidden="true" />
              Plan{" "}
              <span className="text-muted-foreground tabular-nums">
                {agentCount.format(done)}/{agentCount.format(total)}
              </span>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Plan</DrawerTitle>
                <DrawerDescription>{AGENT_SESSION_TITLE}</DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="pb-6">
                <AgentPlanSteps plan={agent.session.plan} />
              </DrawerBody>
            </DrawerContent>
          </Drawer>
          <Button onClick={agent.restart} size="sm" variant="outline">
            <RotateCcwIcon aria-hidden="true" />
            <span className="max-sm:sr-only">Restart</span>
          </Button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">
          <MessageScrollerProvider autoScroll>
            <MessageScroller>
              <MessageScrollerViewport aria-label="Agent session">
                <MessageScrollerContent
                  aria-busy={agent.busy}
                  className="@container/thread mx-auto w-full max-w-3xl gap-6 px-4 pt-4 pb-6"
                >
                  {agent.session.entries.map((entry) => {
                    if (entry.kind === "event") {
                      return (
                        <AgentEventMarker key={entry.id} text={entry.text} />
                      );
                    }
                    if (entry.kind === "user") {
                      return <AgentUserTurn entry={entry} key={entry.id} />;
                    }
                    return (
                      <AgentReplyTurn
                        entry={entry}
                        key={entry.id}
                        onAnswer={agent.answer}
                        onApprove={agent.approve}
                        onDeny={agent.deny}
                      />
                    );
                  })}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
        </div>

        <footer className="shrink-0 px-4 pt-2 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
          <PromptInput
            className="mx-auto max-w-3xl"
            onStop={agent.stop}
            onSubmit={({ text }) => agent.send(text)}
            status={agent.busy ? "streaming" : "ready"}
          >
            <PromptInputTextarea placeholder="Message the agent" />
            <PromptInputToolbar>
              <PromptInputSubmit />
            </PromptInputToolbar>
          </PromptInput>
        </footer>
      </div>

      <aside
        aria-labelledby={planHeadingId}
        className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto overscroll-y-contain border-s p-4 lg:flex"
      >
        <div>
          <h2 className="font-medium text-sm" id={planHeadingId}>
            Plan
          </h2>
          <p className="text-muted-foreground text-xs">{AGENT_SESSION_TITLE}</p>
        </div>
        <AgentPlanSteps plan={agent.session.plan} />
      </aside>
    </div>
  );
}
