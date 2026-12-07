import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import CardView from "./components/Card";
import { randomResting } from "./cardMotion";
import { deck, getCardFilename } from "./cards";
import { useTimeline } from "./useTimeline";

const cardImages = [...deck.map(getCardFilename), "/cards/back.jpg"];

/** Time for a whole deal, and for sweeping one card back off the table. */
const DEAL_MS = 1600;
const RETURN_MS = 1100;
/** Delay before the next card down starts going back when clearing. */
const CLEAR_STAGGER_MS = 120;

function getCardLabel(card: (typeof deck)[number]) {
  if ("name" in card) return card.name;
  const displayRank =
    typeof card.rank === "string" ? card.rank[0].toUpperCase() + card.rank.slice(1) : card.rank;
  return `${displayRank} of ${card.suit[0].toUpperCase()}${card.suit.slice(1)}`;
}

function App() {
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState("0");
  const [pile, setPile] = useState(() => [{ id: 0, index: 0, resting: randomResting() }]);
  const { progress, playing, seek, play, stop } = useTimeline();
  const clearing = useTimeline();
  const top = pile.at(-1);
  // Clearing returns the top card first; each one under it starts a stagger later.
  const clearMs = RETURN_MS + (pile.length - 1) * CLEAR_STAGGER_MS;
  const busy = playing || clearing.playing;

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
    if (!isReady) return;
    void play(1, DEAL_MS);
    return stop;
  }, [isReady, play, stop]);

  async function drawCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const index = Number(selectedIndex);
    // Let a paused deal land before the next card goes on top of it.
    if (!(await play(1, DEAL_MS))) return;
    setPile((cards) => [...cards, { id: cards.length, index, resting: randomResting() }]);
    seek(0);
    await play(1, DEAL_MS);
  }

  function togglePlaying() {
    if (playing) {
      stop();
      return;
    }
    if (progress >= 1) seek(0);
    void play(1, DEAL_MS);
  }

  async function clearTable() {
    // Let a paused deal land before picking the pile back up.
    if (!(await play(1, DEAL_MS))) return;
    if (!(await clearing.play(1, clearMs))) return;
    setPile([]);
    clearing.seek(0);
  }

  if (!isReady) {
    const loadProgress = Math.round((loadedCount / cardImages.length) * 100);

    return (
      <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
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
    <main className="flex min-h-screen flex-col items-center overflow-hidden bg-black px-6 py-8 text-white sm:py-10">
      <form className="z-10 w-full max-w-md" onSubmit={drawCard}>
        <label className="mb-2 block text-sm text-[#d7c7b0]" htmlFor="card-choice">
          Choose from the deck
        </label>
        <div className="flex gap-2">
          <select
            className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#15120f] px-4 py-3 text-base text-white outline-none transition-colors focus:border-[#d8b77d]"
            id="card-choice"
            value={selectedIndex}
            onChange={(event) => setSelectedIndex(event.target.value)}
          >
            {deck.map((card, index) => (
              <option key={`${index}-${getCardFilename(card)}`} value={index}>
                {getCardLabel(card)}
              </option>
            ))}
          </select>
          <button
            className="shrink-0 rounded-lg border border-[#d8b77d]/70 bg-[#d8b77d] px-5 py-3 text-base text-black transition-colors hover:bg-[#efd5a6] disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={busy}
          >
            Draw card
          </button>
          <button
            className="shrink-0 rounded-lg border border-white/20 bg-[#15120f] px-4 py-3 text-base text-white transition-colors hover:border-[#d8b77d] disabled:opacity-60"
            type="button"
            onClick={clearTable}
            disabled={busy || pile.length === 0}
          >
            Clear
          </button>
        </div>
      </form>

      <section
        className="relative flex min-h-[min(55vh,620px)] w-full flex-1 items-center justify-center"
        aria-live="polite"
        aria-label="Dealt tarot cards"
      >
        <div className="grid">
          {pile.map((entry, position) => {
            const depth = pile.length - 1 - position;
            const returned = (clearing.progress * clearMs - depth * CLEAR_STAGGER_MS) / RETURN_MS;
            const sweeping = clearing.progress > 0;
            let cardProgress = depth === 0 ? progress : 1;
            if (sweeping) cardProgress = 1 - Math.min(1, Math.max(0, returned));
            return (
              <div key={entry.id} className="[grid-area:1/1]">
                <CardView
                  card={deck[entry.index]}
                  progress={cardProgress}
                  flip={!sweeping}
                  resting={entry.resting}
                />
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-2 min-h-5 text-center text-sm text-white/45">
        {top && getCardLabel(deck[top.index])}
      </p>
      <div className="z-10 mt-2 flex w-full max-w-md items-center gap-3">
        <button
          className="w-20 shrink-0 rounded-lg border border-white/20 bg-[#15120f] px-3 py-2 text-sm text-white transition-colors hover:border-[#d8b77d] disabled:opacity-60"
          type="button"
          onClick={togglePlaying}
          disabled={clearing.playing || !top}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <input
          className="min-w-0 flex-1 accent-[#d8b77d]"
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={progress}
          onChange={(event) => seek(Number(event.target.value))}
          disabled={clearing.playing || !top}
          aria-label="Deal timeline"
        />
        <output className="w-24 shrink-0 text-right text-sm text-white/60">
          {Math.round(progress * DEAL_MS)} / {DEAL_MS} ms
        </output>
      </div>
    </main>
  );
}

export default App;
