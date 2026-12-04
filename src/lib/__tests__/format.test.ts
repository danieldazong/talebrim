/// <reference types="jest" />

import { formatCount, formatCountSpoken, titleCase } from "@/lib/format";

describe("titleCase", () => {
  it("re-cases the all-caps banner title the owner reported", () => {
    expect(titleCase("THEY INVADED THE WRONG PLANET, EARTH WAS WAITING.")).toBe(
      "They Invaded the Wrong Planet, Earth Was Waiting.",
    );
  });

  it("gives the same title whatever case the admin typed it in", () => {
    const expected = "They Invaded the Wrong Planet, Earth Was Waiting.";
    const typed = [
      "THEY INVADED THE WRONG PLANET, EARTH WAS WAITING.",
      "they invaded the wrong planet, earth was waiting.",
      "They invaded the wrong planet, Earth was waiting.",
      "They Invaded The Wrong Planet, Earth Was Waiting.",
      "tHeY iNvAdEd ThE wRoNg PlAnEt, EaRtH wAs WaItInG.",
    ];
    for (const title of typed) expect(titleCase(title)).toBe(expected);
  });

  it("keeps the live catalogue's other titles as they read", () => {
    expect(titleCase("Man of Ashes 001")).toBe("Man of Ashes 001");
    expect(titleCase("Eternal Eclipse")).toBe("Eternal Eclipse");
    expect(titleCase("(PART 1) Whispers In the Mist")).toBe("(Part 1) Whispers in the Mist");
  });

  it("keeps articles, short conjunctions and short prepositions lowercase in the middle", () => {
    expect(titleCase("THE END OF THE WORLD AS WE KNOW IT")).toBe("The End of the World as We Know It");
    expect(titleCase("BORN TO BE WOLF")).toBe("Born to Be Wolf");
    expect(titleCase("A WALK TO REMEMBER")).toBe("A Walk to Remember");
  });

  it("capitalises a small word that opens or closes the title", () => {
    expect(titleCase("OF MICE AND MEN")).toBe("Of Mice and Men");
    expect(titleCase("WHAT DREAMS ARE MADE OF")).toBe("What Dreams Are Made Of");
  });

  it("capitalises a small word that opens a subtitle, a sentence or a bracket", () => {
    expect(titleCase("LUNA'S REVENGE: THE RISE OF THE MOON")).toBe("Luna's Revenge: The Rise of the Moon");
    expect(titleCase("I DIVORCED HIM. THE BILLIONAIRE WANTS ME BACK.")).toBe(
      "I Divorced Him. The Billionaire Wants Me Back.",
    );
    expect(titleCase("(PART 1) THE WHISPERS")).toBe("(Part 1) The Whispers");
    expect(titleCase("WAIT… THE WOLF")).toBe("Wait… The Wolf");
    expect(titleCase("ALPHA — THE KING OF THE NORTH")).toBe("Alpha — The King of the North");
    expect(titleCase("ALPHA - THE KING")).toBe("Alpha - The King");
  });

  it("leaves a small word after a comma or inside a hyphenated word lowercase", () => {
    expect(titleCase("RUN, THE WOLF IS COMING")).toBe("Run, the Wolf Is Coming");
    expect(titleCase("UP-TO-DATE")).toBe("Up-to-Date");
  });

  it("keeps apostrophes inside their word", () => {
    expect(titleCase("THE ALPHA'S CONTRACT")).toBe("The Alpha's Contract");
    expect(titleCase("THE ALPHA’S CONTRACT")).toBe("The Alpha’s Contract");
    expect(titleCase("DON'T LOOK BACK")).toBe("Don't Look Back");
    expect(titleCase("I'M YOURS")).toBe("I'm Yours");
    expect(titleCase("I'LL FIND YOU")).toBe("I'll Find You");
  });

  it("capitalises each part of a hyphenated word", () => {
    expect(titleCase("HALF-BLOOD PRINCE")).toBe("Half-Blood Prince");
  });

  it("leaves digits alone, and a number's letters lowercase", () => {
    expect(titleCase("THE 1ST NIGHT")).toBe("The 1st Night");
    expect(titleCase("THE WOLF OF 1989")).toBe("The Wolf of 1989");
  });

  it("keeps listed acronyms and sequel numerals in capitals, possessives included", () => {
    expect(titleCase("THE CEO'S SECRET BABY")).toBe("The CEO's Secret Baby");
    expect(titleCase("the ceo's secret baby")).toBe("The CEO's Secret Baby");
    expect(titleCase("THE FBI AND THE WOLF")).toBe("The FBI and the Wolf");
    expect(titleCase("ALPHA'S CLAIM II")).toBe("Alpha's Claim II");
    expect(titleCase("alpha's claim iii")).toBe("Alpha's Claim III");
  });

  it("does not treat the names Vi and Xi as numerals", () => {
    expect(titleCase("VI AND THE WOLF")).toBe("Vi and the Wolf");
    expect(titleCase("XI WEI")).toBe("Xi Wei");
  });

  it("re-cases accented letters", () => {
    expect(titleCase("ÉCLAT OF THE NIGHT")).toBe("Éclat of the Night");
    expect(titleCase("ÜBER ALPHA")).toBe("Über Alpha");
  });

  it("opens the title at its first word, whatever symbol stands before it", () => {
    expect(titleCase("★ THE WOLF")).toBe("★ The Wolf");
    expect(titleCase("THE WOLF 🐺 AND THE MOON")).toBe("The Wolf 🐺 and the Moon");
  });

  it("never changes spacing or punctuation", () => {
    expect(titleCase("  wolf   moon  ")).toBe("  Wolf   Moon  ");
    expect(titleCase("wolf & moon: \"night\"!")).toBe("Wolf & Moon: \"Night\"!");
  });

  it("passes through text with no words", () => {
    expect(titleCase("")).toBe("");
    expect(titleCase("   ")).toBe("   ");
    expect(titleCase("!!!")).toBe("!!!");
    expect(titleCase("123")).toBe("123");
  });

  it("is stable: a title already in Title Case comes back as it was", () => {
    const titles = [
      "They Invaded the Wrong Planet, Earth Was Waiting.",
      "The CEO's Secret Baby",
      "(Part 1) Whispers in the Mist",
      "Luna's Revenge: The Rise of the Moon",
      "What Dreams Are Made Of",
    ];
    for (const title of titles) expect(titleCase(title)).toBe(title);
  });
});

// The rail's counts (D19; design § 11.3): shortened from a thousand, rounding down.
describe("formatCount", () => {
  it("shows a count below a thousand as it is", () => {
    expect(formatCount(1)).toBe("1");
    expect(formatCount(86)).toBe("86");
    expect(formatCount(999)).toBe("999");
    expect(formatCount(86.9)).toBe("86");
  });

  it("shortens from a thousand, rounding down, one decimal below ten of a unit and none from ten", () => {
    expect(formatCount(1_000)).toBe("1K");
    expect(formatCount(1_099)).toBe("1K");
    expect(formatCount(1_700)).toBe("1.7K");
    expect(formatCount(1_799)).toBe("1.7K");
    expect(formatCount(9_999)).toBe("9.9K");
    expect(formatCount(10_000)).toBe("10K");
    expect(formatCount(12_431)).toBe("12K");
    expect(formatCount(999_999)).toBe("999K");
    expect(formatCount(1_000_000)).toBe("1M");
    expect(formatCount(1_250_000)).toBe("1.2M");
    expect(formatCount(2_500_000_000)).toBe("2.5B");
  });

  it("never rounds a count up, at any thousand", () => {
    for (let thousands = 1; thousands < 100; thousands += 1) {
      expect(formatCount(thousands * 1_000)).toBe(`${thousands}K`);
      expect(formatCount(thousands * 1_000 + 999)).toBe(thousands < 10 ? `${thousands}.9K` : `${thousands}K`);
    }
  });

  it("is 0 for nothing, which the caller shows as its word", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(0.5)).toBe("0");
  });
});

describe("formatCountSpoken", () => {
  it("says the exact count, grouped", () => {
    expect(formatCountSpoken(86)).toBe("86");
    expect(formatCountSpoken(2_431)).toBe((2_431).toLocaleString());
    expect(formatCountSpoken(2_431)).toMatch(/^2.?431$/);
    expect(formatCountSpoken(1_799.9)).toBe((1_799).toLocaleString());
    expect(formatCountSpoken(0)).toBe("0");
  });
});
