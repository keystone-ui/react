"use client";

// Adapted from shadcn/ui's Chat recipe (MIT): an agent turn groups its steps
// into one Trace above the reply.

import { BotIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AgentQuestions } from "@/components/agent-questions";
import {
  AGENT_NAME,
  type AgentAnswers,
  type AgentPart,
  type AgentReplyEntry,
  type AgentUserEntry,
} from "@/components/agent-session-data";
import {
  AgentApprovalRequest,
  AgentReasoningStep,
  AgentSourcesStep,
  AgentToolStep,
} from "@/components/agent-steps";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Marker, MarkerContent } from "@/components/ui/marker";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
} from "@/components/ui/message";
import { MessageScrollerItem } from "@/components/ui/message-scroller";
import { Trace } from "@/components/ui/trace";

/** What you sent: your task, your answers, a note. */
export function AgentUserTurn({ entry }: { entry: AgentUserEntry }) {
  return (
    <MessageScrollerItem messageId={entry.id} scrollAnchor>
      <Message align="end">
        <MessageContent>
          <MessageHeader>
            You
            <time className="font-normal">{entry.time}</time>
          </MessageHeader>
          <Bubble variant="muted">
            <BubbleContent className="whitespace-pre-wrap">
              {entry.text}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
}

function isTraceStep(part: AgentPart) {
  return (
    part.kind === "reasoning" || part.kind === "tool" || part.kind === "sources"
  );
}

function AgentTraceStep({ part }: { part: AgentPart }) {
  switch (part.kind) {
    case "reasoning":
      return <AgentReasoningStep part={part} />;
    case "tool":
      return <AgentToolStep part={part} />;
    case "sources":
      return <AgentSourcesStep part={part} />;
    default:
      return null;
  }
}

interface AgentReplyTurnProps {
  entry: AgentReplyEntry;
  onAnswer: (answers: AgentAnswers) => void;
  onApprove: () => void;
  onDeny: () => void;
}

/**
 * One turn of the agent's: consecutive steps (thinking, commands, edits,
 * sources) share a Trace, and its text, approval requests and questions sit
 * between them in the order they arrived.
 */
export function AgentReplyTurn({
  entry,
  onAnswer,
  onApprove,
  onDeny,
}: AgentReplyTurnProps) {
  const blocks: ReactNode[] = [];
  let steps: AgentPart[] = [];
  const flush = () => {
    if (steps.length > 0) {
      blocks.push(
        <Trace key={`trace-${steps[0]?.id}`}>
          {steps.map((part) => (
            <AgentTraceStep key={part.id} part={part} />
          ))}
        </Trace>
      );
      steps = [];
    }
  };

  for (const part of entry.parts) {
    if (isTraceStep(part)) {
      steps.push(part);
      continue;
    }
    flush();
    if (part.kind === "text") {
      blocks.push(
        <Bubble key={part.id} variant="ghost">
          <BubbleContent className="whitespace-pre-wrap">
            {part.text}
          </BubbleContent>
        </Bubble>
      );
    } else if (part.kind === "approval") {
      blocks.push(
        <AgentApprovalRequest
          key={part.id}
          onApprove={onApprove}
          onDeny={onDeny}
          part={part}
        />
      );
    } else if (part.kind === "questions") {
      blocks.push(<AgentQuestions key={part.id} onAnswer={onAnswer} />);
    }
  }
  flush();

  return (
    <MessageScrollerItem messageId={entry.id}>
      <Message>
        {/* When the thread is narrower than 16rem of text, as on a phone
            with large text, the avatar gives its column to the steps and
            the approval, whose Approve would not fit beside it. The header
            still names the agent. */}
        <MessageAvatar className="@max-[16rem]/thread:hidden self-start">
          <Avatar>
            <AvatarFallback className="bg-primary text-primary-foreground">
              <BotIcon aria-hidden="true" className="size-4" />
            </AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent className="gap-3">
          <MessageHeader className="px-0">
            {AGENT_NAME}
            <time className="font-normal">{entry.time}</time>
          </MessageHeader>
          {blocks}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
}

/** A note between turns. */
export function AgentEventMarker({ text }: { text: string }) {
  return (
    <MessageScrollerItem>
      <Marker variant="separator">
        <MarkerContent className="text-xs">{text}</MarkerContent>
      </Marker>
    </MessageScrollerItem>
  );
}
