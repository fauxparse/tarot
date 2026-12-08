import { snakeCase, sortBy, upperFirst } from "es-toolkit";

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

const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "page", "knight", "queen", "king"] as const;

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

const cardImageBase = `${import.meta.env.BASE_URL}cards/`;
export const cardBackImage = `${cardImageBase}back.jpg`;

export const getCardFilename = (card: Card) => {
  if (isMajor(card)) {
    return `${cardImageBase}${pad(card.number)}_${snakeCase(card.name)}.jpg`;
  } else {
    const rank = typeof card.rank === "number" ? card.rank : RANKS.indexOf(card.rank) + 1;
    return `${cardImageBase}${snakeCase(card.suit)}_${pad(rank)}.jpg`;
  }
};

const RANK_PREFIXES: Record<Rank, string> = {
  1: "1",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  page: "P",
  knight: "N",
  queen: "Q",
  king: "K",
} as const;

const INVERSE_RANK_PREFIXES: Record<string, Rank> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  P: "page",
  N: "knight",
  Q: "queen",
  K: "king",
} as const;

export const rankFromPrefix = (prefix: string) => INVERSE_RANK_PREFIXES[prefix.toUpperCase()];

const SUIT_PREFIXES: Record<Suit, string> = {
  cups: "C",
  pentacles: "P",
  swords: "S",
  wands: "W",
} as const;

const RANK_DESCRIPTIONS: Record<Rank, string> = {
  1: "Ace",
  2: "Two",
  3: "Three",
  4: "Four",
  5: "Five",
  6: "Six",
  7: "Seven",
  8: "Eight",
  9: "Nine",
  10: "Ten",
  page: "Page",
  knight: "Knight",
  queen: "Queen",
  king: "King",
} as const;

const ROMAN_NUMERALS: Record<number, string> = {
  0: "0",
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
  11: "XI",
  12: "XII",
  13: "XIII",
  14: "XIV",
  15: "XV",
  16: "XVI",
  17: "XVII",
  18: "XVIII",
  19: "XIX",
  20: "XX",
  21: "XXI",
} as const;

export const describe = (card: Card) => {
  if (isMajor(card)) {
    return `${ROMAN_NUMERALS[card.number]} ${MAJOR[card.number].name}`;
  } else {
    return `${RANK_DESCRIPTIONS[card.rank]} of ${upperFirst(card.suit)}`;
  }
};

const cardMatcher = (card: Card) => {
  if (isMajor(card)) {
    return new RegExp(`^${card.name.toLowerCase().split("").join("?")}?$`, "i");
  } else {
    return new RegExp(`^${RANK_PREFIXES[card.rank]}${SUIT_PREFIXES[card.suit]}?$`, "i");
  }
};

const matchers = sortBy(deck, [(card) => (isMinor(card) ? -1 : 1)]).map(
  (card) => [cardMatcher(card), card] as [RegExp, Card],
);

export const matchCard = (input: string) => {
  if (!input) {
    return [];
  }

  return matchers.reduce((acc, [matcher, card]) => {
    if (matcher.test(input)) {
      acc.push(card);
    }
    return acc;
  }, [] as Card[]);
};
