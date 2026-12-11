import { useEffect, useEffectEvent, useState } from "react";
import type { CSSProperties } from "react";
import CardView from "./components/Card";
import { randomResting } from "./cardMotion";
import type { Resting } from "./cardMotion";
import { cardBackImage, deck, getCardFilename } from "./cards";
import { listen, send } from "./tableChannel";
import type { TableMessage } from "./tableChannel";
import { useTimeline } from "./useTimeline";

const cardImages = [...deck.map(getCardFilename), cardBackImage];

/** Time for a whole deal, and for sweeping one card back off the table. */
const DEAL_MS = 1600;
const RETURN_MS = 1100;
/** Delay before the next card down starts going back when clearing. */
const CLEAR_STAGGER_MS = 120;
const PILE_PITCH = 1.14;
const PILE_STAGGER_MS = 70;
const MAX_PILE_STAGGER_MS = 300;

type Dealt = { id: number; index: number; resting: Resting; joggle?: Resting };
type Pile = { id: number; cards: Dealt[] };

/** The card table, for the projector: deals and clears whatever the controls window asks for. */
function Table() {
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [piles, setPiles] = useState<Pile[]>([]);
  const dealing = useTimeline();
  const clearing = useTimeline();
  const busy = dealing.playing || clearing.playing;
  const cardCount = piles.reduce((count, pile) => count + pile.cards.length, 0);
  // Sweep in reverse deal order, across all piles.
  const clearMs = RETURN_MS + Math.max(0, cardCount - 1) * CLEAR_STAGGER_MS;

  useEffect(() => {
    document.title = "Card table";
  }, []);

  useEffect(() => {
    let loaded = 0;
    let cancelled = false;

    for (const src of cardImages) {
      const image = new Image();
      const finish = () => {
        if (cancelled) return;
        loaded += 1;
        setLoadedCount(loaded);
        if (loaded === cardImages.length) setIsReady(true);
      };
      image.onload = finish;
      image.onerror = finish;
      image.src = src;
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const toggle = () =>
      void (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen());
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "f") toggle();
    };
    const onChange = () => setFullscreen(document.fullscreenElement !== null);
    window.addEventListener("dblclick", toggle);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("dblclick", toggle);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  const announce = useEffectEvent(() => {
    send({ kind: "status", cards: piles.flatMap((pile) => pile.cards.map((card) => card.index)), busy });
  });

  useEffect(() => {
    if (isReady) announce();
  }, [isReady, piles, busy]);

  const onMessage = useEffectEvent((message: TableMessage) => {
    switch (message.kind) {
      case "hello":
        announce();
        break;
      case "deal": {
        if (busy) break;
        const card = { id: cardCount, index: message.card, resting: randomResting() };
        const last = piles.at(-1);
        if (!last || message.newPile) {
          const shifted = piles.map((pile) => ({
            ...pile,
            cards: pile.cards.map((entry) => ({ ...entry, joggle: randomResting() })),
          }));
          setPiles([...shifted, { id: card.id, cards: [card] }]);
        } else {
          setPiles([...piles.slice(0, -1), { ...last, cards: [...last.cards, card] }]);
        }
        dealing.seek(0);
        void dealing.play(1, DEAL_MS);
        break;
      }
      case "clear":
        if (!busy && cardCount > 0) void clearTable();
        break;
    }
  });

  async function clearTable() {
    if (!(await clearing.play(1, clearMs))) return;
    setPiles([]);
    clearing.seek(0);
  }

  useEffect(() => {
    if (!isReady) return;
    const stopListening = listen((message) => onMessage(message));
    const sayClosed = () => send({ kind: "closed" });
    window.addEventListener("pagehide", sayClosed);
    return () => {
      stopListening();
      window.removeEventListener("pagehide", sayClosed);
    };
  }, [isReady]);

  if (!isReady) {
    const loadProgress = Math.round((loadedCount / cardImages.length) * 100);

    return (
      <main className="flex h-screen items-center justify-center bg-black px-6 text-white">
        <section className="w-full max-w-sm space-y-3" aria-label="Loading cards">
          <div className="flex justify-between text-sm text-[#d7c7b0]">
            <span>Preparing the deck</span>
            <span>{loadProgress}%</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-label="Card images loaded"
            aria-valuenow={loadedCount}
            aria-valuemin={0}
            aria-valuemax={cardImages.length}
          >
            <div
              className="h-full rounded-full bg-[#d8b77d] transition-[width] duration-300"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </section>
      </main>
    );
  }

  const rowWidthInCards = 1 + Math.max(0, piles.length - 1) * PILE_PITCH;
  const tableStyle: CSSProperties & { "--card-w": string } = {
    "--card-w": `min(60vw, 42vh, ${88 / rowWidthInCards}vw)`,
  };
  const staggerMs = Math.min(PILE_STAGGER_MS, MAX_PILE_STAGGER_MS / Math.max(1, piles.length - 1));
  const sweeping = clearing.progress > 0;

  return (
    <main
      className={`relative flex h-screen items-center justify-center overflow-hidden bg-black text-white ${fullscreen ? "cursor-none" : ""}`}
      aria-label="Card table"
    >
      {!fullscreen && (
        <p className="absolute left-4 top-3 z-10 text-sm text-white/40">
          Double-click or press F for full screen
        </p>
      )}
      <div className="absolute inset-0" style={tableStyle} aria-live="polite">
        {piles.map((pile, index) => {
          const offset = (index - (piles.length - 1) / 2) * PILE_PITCH;
          const transitionDelay = `${index * staggerMs}ms`;
          return (
            <div
              key={pile.id}
              className="absolute top-1/2 grid -translate-x-1/2 -translate-y-1/2 transition-[left] duration-500 ease-in-out motion-reduce:transition-none"
              style={{ left: `calc(50% + var(--card-w) * ${offset})`, transitionDelay }}
            >
              {pile.cards.map((entry) => {
                const depth = cardCount - 1 - entry.id;
                const returned = (clearing.progress * clearMs - depth * CLEAR_STAGGER_MS) / RETURN_MS;
                const progress = sweeping
                  ? 1 - Math.min(1, Math.max(0, returned))
                  : depth === 0 ? dealing.progress : 1;
                const joggle = entry.joggle;
                return (
                  <div
                    key={entry.id}
                    className="[grid-area:1/1] transition-transform duration-500 ease-in-out motion-reduce:transition-none"
                    style={{
                      transform: joggle
                        ? `translate(${joggle.x * 50}%, ${joggle.y * 50}%) rotate(${joggle.angle * 0.5}deg)`
                        : undefined,
                      transitionDelay,
                    }}
                  >
                    <CardView
                      card={deck[entry.index]}
                      progress={progress}
                      flip={!sweeping}
                      resting={entry.resting}
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default Table;
