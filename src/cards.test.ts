import { describe, it, expect } from "vitest";
import { getCardFilename, matchCard, type Rank } from "./cards";

describe("getCardFilename", () => {
  it.each<{ rank: Rank; number: number }>([
    { rank: 10, number: 10 },
    { rank: "page", number: 11 },
    { rank: "knight", number: 12 },
    { rank: "queen", number: 13 },
    { rank: "king", number: 14 },
  ])("uses artwork $number for rank $rank", ({ rank, number }) => {
    expect(getCardFilename({ rank, suit: "pentacles" })).toBe(`${import.meta.env.BASE_URL}cards/pentacles_${number}.jpg`);
  });
});

describe("matchCard", () => {
  describe("with a partial major match", () => {
    const matches = matchCard("emp");

    it("matches The Emperor", () => {
      expect(matches).toContainEqual({ number: 4, name: "The Emperor" });
    });

    it("matches The Empress", () => {
      expect(matches).toContainEqual({ number: 3, name: "The Empress" });
    });

    it("matches Temperance", () => {
      expect(matches).toContainEqual({ number: 14, name: "Temperance" });
    });

    it("does not match The Fool", () => {
      expect(matches).not.toContainEqual({ number: 0, name: "The Fool" });
    });
  });

  describe("with a bad match", () => {
    const matches = matchCard("xqx");

    it("does not match anything", () => {
      expect(matches).toHaveLength(0);
    });
  });

  describe("with a partial minor match", () => {
    const matches = matchCard("5");

    it("matches the 5 of Cups", () => {
      expect(matches).toContainEqual({ rank: 5, suit: "cups" });
    });

    it("matches the 5 of Pentacles", () => {
      expect(matches).toContainEqual({ rank: 5, suit: "pentacles" });
    });

    it("matches the 5 of Swords", () => {
      expect(matches).toContainEqual({ rank: 5, suit: "swords" });
    });

    it("matches the 5 of Wands", () => {
      expect(matches).toContainEqual({ rank: 5, suit: "wands" });
    });

    it("does not match the 6 of Swords", () => {
      expect(matches).not.toContainEqual({ rank: 6, suit: "swords" });
    });
  });

  describe("with a 1", () => {
    const matches = matchCard("1");

    it("matches the 1 of Cups", () => {
      expect(matches).toContainEqual({ rank: 1, suit: "cups" });
    });

    it("does not match the 10 of Pentacles", () => {
      expect(matches).not.toContainEqual({ rank: 10, suit: "pentacles" });
    });
  });

  describe("with a full minor match", () => {
    const matches = matchCard("5c");

    it("matches the 5 of Cups", () => {
      expect(matches).toContainEqual({ rank: 5, suit: "cups" });
    });

    it("does not match the 5 of Pentacles", () => {
      expect(matches).not.toContainEqual({ rank: 5, suit: "pentacles" });
    });

    it("does not match the 5 of Swords", () => {
      expect(matches).not.toContainEqual({ rank: 5, suit: "swords" });
    });

    it("does not match the 5 of Wands", () => {
      expect(matches).not.toContainEqual({ rank: 5, suit: "wands" });
    });
  });

  describe("with a non-numeric partial match", () => {
    const matches = matchCard("p");

    it("matches the Page of Cups", () => {
      expect(matches).toContainEqual({ rank: "page", suit: "cups" });
    });

    it("does not match the 5 of Pentacles", () => {
      expect(matches).not.toContainEqual({ rank: 5, suit: "pentacles" });
    });

    it("matches Temperance", () => {
      expect(matches).toContainEqual({ number: 14, name: "Temperance" });
    });
  });
});
