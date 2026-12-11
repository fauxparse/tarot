import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { describe, matchCard, rankFromPrefix, type Card, type Rank } from "../cards";
import { upperFirst } from "es-toolkit";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

type KeyboardProps = {
  onChooseCard: (card: Card, newPile: boolean) => void;
  onClearTable: () => void;
};

type Match = Card | { incompleteRank: Rank };

const MAX_MATCHES = 7;

export const Keyboard = ({ onChooseCard, onClearTable }: KeyboardProps) => {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  const matches: Match[] = useMemo(() => {
    const rank = rankFromPrefix(query);
    if (rank) {
      return [{ incompleteRank: rank }];
    }
    return matchCard(query);
  }, [query]);

  const moveSelection = useEffectEvent((offset: -1 | 1) => {
    if (matches.length === 0) return;
    setSelectedIndex((current) =>
      Math.min(matches.length - 1, Math.max(0, current + offset), MAX_MATCHES - 1),
    );
  });

  const submitQuery = useEffectEvent((event: KeyboardEvent) => {
    if (!query) return;
    event.preventDefault();
    const selected = matches[selectedIndex];
    if (selected && !("incompleteRank" in selected)) onChooseCard(selected, event.shiftKey);
    setQuery("");
    setSelectedIndex(0);
  });

  const clearTable = useEffectEvent(() => {
    onClearTable();
    setQuery("");
    setSelectedIndex(0);
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case "Backspace":
          setQuery((current) => current.slice(0, -1));
          setSelectedIndex(0);
          break;
        case "Enter":
          submitQuery(event);
          break;
        case "Escape":
          setQuery("");
          setSelectedIndex(0);
          break;
        case "ArrowUp":
        case "ArrowDown":
          event.preventDefault();
          moveSelection(event.key === "ArrowUp" ? -1 : 1);
          break;
        case "!":
          clearTable();
          break;
        default:
          if (event.key.length === 1) {
            setQuery((current) => current + event.key.toUpperCase());
            setSelectedIndex(0);
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="flex flex-row items-start w-full gap-8">
      <div className="flex flex-col gap-y-8 items-end w-xs shrink-0 border-r border-neutral-600 px-8 py-3 text-right **:[em]:not-italic **:[em]:tracking-wide **:[em]:[font-variant:small-caps] **:[em]:text-white text-neutral-400">
        <div className="flex flex-col items-end w-full gap-2">
          <h3 className="text-sm uppercase font-normal tracking-widest text-neutral-200">
            Minor Arcana
          </h3>
          <p className="text-lg">
            Type the <em>rank</em> (1–10, P, N, Q, K)
            <br /> followed by the <em>suit</em> (C, P, S, W)
          </p>
          <div className="grid grid-cols-[1fr_1em_1fr_1em] gap-x-4 gap-y-2 **:[dt]:justify-self-center **:[dt]:text-white **:[dt]:col-start-2 **:[dd]:col-start-1 **:[dl]:grid-flow-row-dense">
            <dl className="grid grid-cols-subgrid col-span-2">
              <dt>P</dt>
              <dd>Page</dd>
              <dt>N</dt>
              <dd>Knight</dd>
              <dt>Q</dt>
              <dd>Queen</dd>
              <dt>K</dt>
              <dd>King</dd>
            </dl>
            <dl className="grid grid-cols-subgrid col-span-2">
              <dt>C</dt>
              <dd>Cups</dd>
              <dt>P</dt>
              <dd>Pentacles</dd>
              <dt>S</dt>
              <dd>Swords</dd>
              <dt>W</dt>
              <dd>Wands</dd>
            </dl>
          </div>
        </div>
        <div className="flex flex-col items-end w-full gap-2">
          <h3 className="text-sm uppercase font-normal tracking-widest text-neutral-200">
            Major Arcana
          </h3>
          <p className="text-lg">Type all or part of the card name</p>
        </div>
        <div className="flex flex-col items-end w-full gap-2">
          <p className="text-pretty">
            Press <em>enter</em> to draw onto the current pile
          </p>
          <p className="text-pretty">
            Press <em>shift + enter</em> to start a new pile
          </p>
          <p className="text-pretty">
            Press <em>!</em> to clear the table
          </p>
        </div>
      </div>
      <div className="grow flex flex-col items-start w-full gap-4">
        <div className="text-4xl font-bold">
          {query || <span className="opacity-50">Type to search…</span>}
        </div>
        <ul className="relative">
          <AnimatePresence mode="popLayout">
            {matches.slice(0, MAX_MATCHES).map((card, index) => {
              const isIncomplete = "incompleteRank" in card;
              const label = isIncomplete
                ? `${upperFirst(String(card.incompleteRank))} of …`
                : describe(card);
              const key =
                "number" in card
                  ? `major-${card.number}`
                  : `rank-${isIncomplete ? card.incompleteRank : card.rank}`;

              return (
                <motion.li
                  key={key}
                  className="group"
                  data-selected={index === selectedIndex}
                  layout={reduceMotion ? false : "position"}
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reduceMotion
                      ? undefined
                      : {
                          opacity: 0,
                          y: -8,
                          transition: { duration: 0.18, delay: index * 0.012, ease: "easeIn" },
                        }
                  }
                  transition={{
                    duration: 0.32,
                    delay: index * 0.035,
                    ease: [0.22, 1, 0.36, 1],
                    layout: { type: "spring", visualDuration: 0.32, bounce: 0.16, delay: 0 },
                  }}
                >
                  <span className="block origin-left text-6xl transition-[scale,opacity] duration-200 ease-out group-data-[selected=false]:scale-75 group-data-[selected=false]:opacity-50 motion-reduce:transition-none">
                    {label}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {matches.length > MAX_MATCHES && (
          <div className="text-2xl opacity-50">…and {matches.length - MAX_MATCHES} more</div>
        )}
      </div>
    </div>
  );
};
