import { snakeCase } from "es-toolkit";

const MAJOR = [
  {
    number: 0,
    name: "The Fool",
  },
  {
    number: 1,
    name: "The Magician",
  },
  {
    number: 2,
    name: "The High Priestess",
  },
  {
    number: 3,
    name: "The Empress",
  },
  {
    number: 4,
    name: "The Emperor",
  },
  {
    number: 5,
    name: "The Hierophant",
  },
  {
    number: 6,
    name: "The Lovers",
  },
  {
    number: 7,
    name: "The Chariot",
  },
  {
    number: 8,
    name: "Strength",
  },
  {
    number: 9,
    name: "The Hermit",
  },
  {
    number: 10,
    name: "Wheel of Fortune",
  },
  {
    number: 11,
    name: "Justice",
  },
  {
    number: 12,
    name: "The Hanged Man",
  },
  {
    number: 13,
    name: "Death",
  },
  {
    number: 14,
    name: "Temperance",
  },
  {
    number: 15,
    name: "The Devil",
  },
  {
    number: 16,
    name: "The Tower",
  },
  {
    number: 17,
    name: "The Star",
  },
  {
    number: 18,
    name: "The Moon",
  },
  {
    number: 19,
    name: "The Sun",
  },
  {
    number: 20,
    name: "Judgement",
  },
  {
    number: 21,
    name: "The World",
  },
] as const;

export type MajorArcana = (typeof MAJOR)[number];

const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, "page", "knight", "queen", "king"] as const;

export type Rank = (typeof RANKS)[number];

const SUITS = ["cups", "pentacles", "swords", "wands"] as const;

export type Suit = (typeof SUITS)[number];

export type MinorArcana = {
  rank: Rank;
  suit: Suit;
};

export const MINOR = SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));

export type Card = MajorArcana | MinorArcana;

export const deck: Card[] = [...MAJOR, ...MINOR] as const;

export const isMajor = (card: Card): card is MajorArcana => "number" in card;

export const isMinor = (card: Card): card is MinorArcana => "rank" in card;

const pad = (number: number) => `${number < 10 ? "0" : ""}${number}`;

export const getCardFilename = (card: Card) => {
  if (isMajor(card)) {
    return `/cards/${pad(card.number)}_${snakeCase(card.name)}.jpg`;
  } else {
    const rank = typeof card.rank === "number" ? card.rank : RANKS.indexOf(card.rank);
    return `/cards/${snakeCase(card.suit)}_${pad(rank)}.jpg`;
  }
};
