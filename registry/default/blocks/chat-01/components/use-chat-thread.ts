"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHAT_EARLIER,
  CHAT_RECENT,
  type ChatEntry,
  type ChatFile,
  type ChatTurnEntry,
  chatReplyFor,
  chatTimeNow,
} from "@/components/chat-thread-data";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * `submitted`: the message went out and the assistant is typing.
 * `streaming`: the reply is arriving word by word. Only `ready` sends.
 */
export type ChatStatus = "ready" | "submitted" | "streaming";

/** How long the typing dots show before the first word. */
const TYPING_MS = 900;
/** The gap between streamed words. */
const WORD_MS = 45;

function isTurn(entry: ChatEntry): entry is ChatTurnEntry {
  return entry.kind === "turn";
}

/**
 * The thread's state and the actions on it. Replies come from a script and
 * stream in on one local timer: Stop clears it and keeps the words so far.
 * Under reduced motion the whole reply arrives at once.
 */
export function useChatThread() {
  const reduceMotion = useReducedMotion();
  const [entries, setEntries] = useState<ChatEntry[]>(CHAT_RECENT);
  const [hasEarlier, setHasEarlier] = useState(true);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const counter = useRef(0);
  const attempt = useRef(0);

  const clearTimer = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const nextId = useCallback((prefix: string) => {
    counter.current += 1;
    return `${prefix}-${counter.current}`;
  }, []);

  const streamReply = useCallback(
    (prompt: string) => {
      const full = chatReplyFor(prompt, attempt.current);
      const id = nextId("reply");
      const reply: ChatTurnEntry = {
        author: "assistant",
        id,
        kind: "turn",
        state: "done",
        text: full,
        time: chatTimeNow(),
      };

      if (reduceMotion) {
        setEntries((current) => [...current, reply]);
        setStatus("ready");
        return;
      }

      const words = full.split(" ");
      let count = 0;
      const tick = () => {
        count += 1;
        const done = count >= words.length;
        const text = words.slice(0, count).join(" ");
        setEntries((current) =>
          current.map((entry) =>
            entry.id === id && isTurn(entry)
              ? { ...entry, state: done ? "done" : "streaming", text }
              : entry
          )
        );
        if (done) {
          timer.current = undefined;
          setStatus("ready");
          return;
        }
        timer.current = setTimeout(tick, WORD_MS);
      };

      setStatus("submitted");
      timer.current = setTimeout(() => {
        setEntries((current) => [
          ...current,
          { ...reply, state: "streaming", text: "" },
        ]);
        setStatus("streaming");
        tick();
      }, TYPING_MS);
    },
    [nextId, reduceMotion]
  );

  const send = useCallback(
    (text: string, files: readonly File[] = []) => {
      if (status !== "ready" || (text.length === 0 && files.length === 0)) {
        return;
      }
      const sent: ChatFile[] = files.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
      }));
      setEntries((current) => [
        ...current,
        {
          author: "me",
          files: sent.length > 0 ? sent : undefined,
          id: nextId("me"),
          kind: "turn",
          state: "done",
          text,
          time: chatTimeNow(),
        },
      ]);
      attempt.current = 0;
      streamReply(text);
    },
    [nextId, status, streamReply]
  );

  const stop = useCallback(() => {
    clearTimer();
    setEntries((current) =>
      current.map((entry) =>
        isTurn(entry) && entry.state === "streaming"
          ? { ...entry, state: "stopped" }
          : entry
      )
    );
    setStatus("ready");
  }, [clearTimer]);

  /** Replaces the last reply with another wording of it. */
  const retry = useCallback(() => {
    const last = entries.at(-1);
    if (status !== "ready" || !last || !isTurn(last)) {
      return;
    }
    if (last.author !== "assistant") {
      return;
    }
    const asked = entries
      .filter(isTurn)
      .filter((entry) => entry.author === "me")
      .at(-1);
    const prompt = asked?.text ?? "";
    setEntries((current) => current.filter((entry) => entry.id !== last.id));
    attempt.current += 1;
    streamReply(prompt);
  }, [entries, status, streamReply]);

  const toggleLike = useCallback((id: string) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.id === id && isTurn(entry)
          ? { ...entry, liked: !entry.liked }
          : entry
      )
    );
  }, []);

  const loadEarlier = useCallback(() => {
    setEntries((current) => [...CHAT_EARLIER, ...current]);
    setHasEarlier(false);
  }, []);

  /** Starts an empty thread. */
  const reset = useCallback(() => {
    clearTimer();
    setEntries([]);
    setHasEarlier(false);
    setStatus("ready");
    attempt.current = 0;
  }, [clearTimer]);

  return {
    entries,
    hasEarlier,
    loadEarlier,
    reset,
    retry,
    send,
    status,
    stop,
    toggleLike,
  };
}
