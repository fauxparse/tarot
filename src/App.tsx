import { useCallback, useEffect, useState } from "react";
import { deck, type Card } from "./cards";
import { listen, send } from "./tableChannel";
import { Keyboard } from "./components/Keyboard";

type TableStatus = { cards: number[]; busy: boolean };

/** The controls: pick cards here, and they are dealt onto the card table in its own window. */
function App() {
  // Null until a card table window answers.
  const [table, setTable] = useState<TableStatus | null>(null);

  useEffect(() => {
    const stopListening = listen((message) => {
      if (message.kind === "status") setTable({ cards: message.cards, busy: message.busy });
      if (message.kind === "closed") setTable(null);
    });
    send({ kind: "hello" });
    return stopListening;
  }, []);

  const drawCard = useCallback(
    (card: Card, newPile: boolean) => {
      if (!table || table.busy) return;
      send({ kind: "deal", card: deck.indexOf(card), newPile });
    },
    [table],
  );

  const clearTable = useCallback(() => {
    if (!table || table.busy) return;
    send({ kind: "clear" });
  }, [table]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-between bg-black px-6 py-8 text-white sm:py-10">
      <Keyboard onChooseCard={drawCard} onClearTable={clearTable} />
      <section
        className="mt-8 w-full max-w-md space-y-4 text-sm text-neutral-400"
        aria-live="polite"
      >
        {table ? (
          <p>The card table is open. Double-click it or press F there for full screen.</p>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p>The card table isn't open.</p>
            <a
              className="shrink-0 rounded-lg border border-white/20 bg-transparent px-4 py-2 text-white transition-colors hover:border-neutral-400 uppercase tracking-widest"
              href="?table"
              target="tarot-card-table"
              onClick={(event) => {
                // A sized window can go straight to the projector; if popups are blocked, the link
                // still opens the table in a new tab.
                const opened = window.open(
                  "?table",
                  "tarot-card-table",
                  "popup,width=1280,height=800",
                );
                if (opened) event.preventDefault();
              }}
            >
              Open card table
            </a>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
