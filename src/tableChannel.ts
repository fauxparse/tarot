import { deck } from "./cards";

/**
 * Messages between the controls and the card table, which run in separate windows of the same
 * browser. The table owns what is on it: the controls ask it to deal or clear, and it reports back.
 */
export type TableMessage =
  /** Controls → table: report your status. */
  | { kind: "hello" }
  /** Controls → table: deal the card at this index in the deck. */
  | { kind: "deal"; card: number }
  /** Controls → table: sweep every card back off the table. */
  | { kind: "clear" }
  /** Table → controls: deck indices of the cards on the table, bottom first, and whether one is moving. */
  | { kind: "status"; cards: number[]; busy: boolean }
  /** Table → controls: the table window is going away. */
  | { kind: "closed" };

const channel = new BroadcastChannel("tarot-card-table");

export function send(message: TableMessage) {
  channel.postMessage(message);
}

/** Calls `handle` with each message from other windows; returns a function that stops listening. */
export function listen(handle: (message: TableMessage) => void) {
  const onMessage = (event: MessageEvent<unknown>) => {
    if (isTableMessage(event.data)) handle(event.data);
  };
  channel.addEventListener("message", onMessage);
  return () => channel.removeEventListener("message", onMessage);
}

function isCard(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < deck.length;
}

function isTableMessage(data: unknown): data is TableMessage {
  if (typeof data !== "object" || data === null || !("kind" in data)) return false;
  switch (data.kind) {
    case "hello":
    case "clear":
    case "closed":
      return true;
    case "deal":
      return "card" in data && isCard(data.card);
    case "status":
      return (
        "cards" in data &&
        Array.isArray(data.cards) &&
        data.cards.every(isCard) &&
        "busy" in data &&
        typeof data.busy === "boolean"
      );
    default:
      return false;
  }
}
