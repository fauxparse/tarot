import { useEffect, useEffectEvent, useRef, useState } from "react";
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

type Dealt = { id: number; index: number; resting: Resting };

/** The card table, for the projector: deals and clears whatever the controls window asks for. */
function Table() {
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [pile, setPile] = useState<Dealt[]>([]);
  const nextId = useRef(0);
  const dealing = useTimeline();
  const clearing = useTimeline();
  const busy = dealing.playing || clearing.playing;
  // Clearing returns the top card first; each one under it starts a stagger later.
  const clearMs = RETURN_MS + (pile.length - 1) * CLEAR_STAGGER_MS;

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
    send({ kind: "status", cards: pile.map((card) => card.index), busy });
  });

  useEffect(() => {
    if (isReady) announce();
  }, [isReady, pile, busy]);

  const onMessage = useEffectEvent((message: TableMessage) => {
    switch (message.kind) {
      case "hello":
        announce();
        break;
      case "deal": {
        if (busy) break;
        const card = { id: nextId.current++, index: message.card, resting: randomResting() };
        setPile((cards) => [...cards, card]);
        dealing.seek(0);
        void dealing.play(1, DEAL_MS);
        break;
      }
      case "clear":
        if (!busy && pile.length > 0) void clearTable();
        break;
    }
  });

  async function clearTable() {
    if (!(await clearing.play(1, clearMs))) return;
    setPile([]);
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
      <div className="grid" aria-live="polite">
        {pile.map((entry, position) => {
          const depth = pile.length - 1 - position;
          const returned = (clearing.progress * clearMs - depth * CLEAR_STAGGER_MS) / RETURN_MS;
          const sweeping = clearing.progress > 0;
          let progress = depth === 0 ? dealing.progress : 1;
          if (sweeping) progress = 1 - Math.min(1, Math.max(0, returned));
          return (
            <div key={entry.id} className="[grid-area:1/1]">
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
    </main>
  );
}

export default Table;
