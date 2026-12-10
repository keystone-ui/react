import {
  FileSearch as FileSearchIcon,
  type LucideIcon,
  Paperclip as PaperclipIcon,
  ReceiptText as ReceiptTextIcon,
  Repeat as RepeatIcon,
  SquarePen as SquarePenIcon,
} from "lucide-react";

/*
 * The scripted conversation behind chat-01. Replace this file with your
 * messages API: the screen only needs turns in order, a day label between
 * days, and a reply to stream for each message the person sends.
 */

export type ChatAuthor = "me" | "assistant";

/** A sent file. Only what the message shows: no bytes. */
export interface ChatFile {
  name: string;
  size: number;
  type: string;
}

/**
 * `streaming` while the reply arrives, `stopped` when the person stopped it
 * part way, `done` otherwise.
 */
export type ChatTurnState = "streaming" | "stopped" | "done";

export interface ChatTurnEntry {
  author: ChatAuthor;
  files?: ChatFile[];
  id: string;
  kind: "turn";
  /** The person liked the reply; shown as a reaction on the bubble. */
  liked?: boolean;
  state: ChatTurnState;
  text: string;
  /** Display time, `HH:MM`. */
  time: string;
}

export interface ChatDayEntry {
  id: string;
  kind: "day";
  label: string;
}

export type ChatEntry = ChatTurnEntry | ChatDayEntry;

export const CHAT_ASSISTANT = {
  name: "Atlas",
  role: "Billing assistant",
} as const;

function turn(
  id: string,
  author: ChatAuthor,
  time: string,
  text: string,
  extra: Partial<ChatTurnEntry> = {}
): ChatTurnEntry {
  return { author, id, kind: "turn", state: "done", text, time, ...extra };
}

/** Loaded on demand by "Load earlier messages". */
export const CHAT_EARLIER: ChatEntry[] = [
  { id: "day-monday", kind: "day", label: "Monday" },
  turn("m1", "me", "16:02", "Hi, I was charged twice for my November plan."),
  turn(
    "m2",
    "assistant",
    "16:02",
    "Sorry about that. Can you send me the invoice so I can check both charges?"
  ),
  turn("m3", "me", "16:04", "Here it is.", {
    files: [
      { name: "invoice-2026-11.pdf", size: 182_400, type: "application/pdf" },
    ],
  }),
  turn(
    "m4",
    "assistant",
    "16:05",
    "Thanks. The second charge is a pending authorization from your bank's card check, not a payment. It drops off your statement within 3 to 5 working days."
  ),
  turn("m5", "me", "16:06", "Great, thank you."),
];

/** What the screen opens with. */
export const CHAT_RECENT: ChatEntry[] = [
  { id: "day-yesterday", kind: "day", label: "Yesterday" },
  turn("m6", "me", "09:12", "The pending charge is still on my statement."),
  turn(
    "m7",
    "assistant",
    "09:13",
    "I can see it too. I asked the payments team to release it today, and you'll get an email once it's gone.",
    { liked: true }
  ),
  turn("m8", "me", "09:14", "Perfect, thanks for chasing it."),
  { id: "day-today", kind: "day", label: "Today" },
  turn(
    "m9",
    "me",
    "10:20",
    "Can I send invoices to our finance team instead of me?"
  ),
  turn(
    "m10",
    "assistant",
    "10:21",
    "Yes. Open Settings, then Billing, and change Billing email. Invoices go to the new address from your next billing date, and you keep access to every past invoice."
  ),
  turn(
    "m11",
    "me",
    "10:23",
    "Done. Here's the screenshot of the new setting.",
    {
      files: [
        { name: "billing-settings.png", size: 412_000, type: "image/png" },
      ],
    }
  ),
  turn(
    "m12",
    "assistant",
    "10:23",
    "That looks right. The next invoice, on 1 January, goes to the new address."
  ),
];

export interface ChatPerson {
  handle: string;
  name: string;
  role: string;
}

/** Who `@` can mention. */
export const CHAT_PEOPLE: ChatPerson[] = [
  { handle: "ana", name: "Ana Ruiz", role: "Finance lead" },
  { handle: "bo", name: "Bo Chen", role: "Account owner" },
  { handle: "kim", name: "Kim Lee", role: "Billing admin" },
];

export interface ChatCommand {
  /** What picking it does: attach files, start a new chat, or start the
   * message with `prompt` for you to finish. */
  action: "attach" | "new-chat" | "prompt";
  description: string;
  icon: LucideIcon;
  id: string;
  name: string;
  prompt: string;
}

/** What `/` at the start of a message offers. */
export const CHAT_COMMANDS: ChatCommand[] = [
  {
    action: "attach",
    description: "Upload from your computer",
    icon: PaperclipIcon,
    id: "attach",
    name: "Attach files",
    prompt: "",
  },
  {
    action: "prompt",
    description: "Ask about a line on an invoice",
    icon: ReceiptTextIcon,
    id: "explain",
    name: "Explain a charge",
    prompt: "Explain the charge for ",
  },
  {
    action: "prompt",
    description: "By month or invoice number",
    icon: FileSearchIcon,
    id: "invoice",
    name: "Find an invoice",
    prompt: "Find my invoice for ",
  },
  {
    action: "prompt",
    description: "Compare plans and switch",
    icon: RepeatIcon,
    id: "plan",
    name: "Change plan",
    prompt: "I'd like to change my plan to ",
  },
  {
    action: "new-chat",
    description: "Start over with an empty thread",
    icon: SquarePenIcon,
    id: "new",
    name: "New chat",
    prompt: "",
  },
];

/** Prompts offered above an empty thread. */
export const CHAT_SUGGESTIONS = [
  "Why was I charged twice?",
  "Change my billing email",
  "Download last month's invoice",
  "Switch to yearly billing",
] as const;

const SCRIPTED: Record<string, string[]> = {
  "Why was I charged twice?": [
    "A second charge for the same amount is almost always a pending authorization: your bank holds the amount while it checks the card, then releases it. It never leaves your account, and it drops off your statement within 3 to 5 working days. If it is still there after a week, send me the invoice and I'll ask the payments team to release it.",
    "Usually it isn't a second payment at all. When a card is checked, the bank places a temporary hold for the plan's price, which looks like a charge until it is released a few days later. Only one of the two ever settles.",
  ],
  "Change my billing email": [
    "Open Settings, then Billing, and edit Billing email. Invoices and payment receipts go to the new address from your next billing date. Past invoices stay in Billing, under Invoice history, for anyone with the billing role.",
    "You can change it in Settings under Billing. The new address gets every invoice from the next billing date on, and the old one stops getting them straight away.",
  ],
  "Download last month's invoice": [
    "Go to Settings, then Billing, then Invoice history, and choose Download next to November. Each invoice is a PDF with your company details and VAT number, ready for your accountant.",
    "Every invoice is in Settings under Billing, in Invoice history. Pick the month and choose Download to get the PDF.",
  ],
  "Switch to yearly billing": [
    "Yearly billing is two months cheaper than paying monthly. Switch in Settings, then Billing, then Change plan. You pay for the year straight away, minus the unused part of this month, and the plan renews on the same date next year.",
    "You can switch under Settings, Billing, Change plan. The year is charged at once, with credit for what is left of this month.",
  ],
};

const FALLBACK = [
  "I can help with invoices, payments, refunds and plan changes. This demo replies from a script, so try one of the suggested questions after you start a new chat, or ask me about a charge on your statement and I'll walk you through what it means and what to do next.",
  "Thanks for the detail. In a real conversation I would look up your account here. This demo only knows a few scripted answers, so start a new chat to see the suggested questions, or keep writing to watch replies stream in.",
];

/**
 * The scripted reply to `text`. `attempt` counts retries, so Retry gives a
 * different wording of the same answer.
 */
export function chatReplyFor(text: string, attempt: number): string {
  const options = SCRIPTED[text] ?? FALLBACK;
  return options[attempt % options.length] ?? FALLBACK[0];
}

/** `HH:MM`, the same shape as the seeded times. */
export function chatTimeNow(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
