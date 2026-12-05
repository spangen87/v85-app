import { formatRowCost, getRowPrice } from "@/lib/atg";

// Radpriser kontrollerade mot ATG:s utdelningar och omsättning (backtest 2026-10-04)
describe("getRowPrice", () => {
  it.each([["V86", 0.25], ["V85", 0.5], ["V75", 0.6], ["V65", 1], ["V64", 1], ["GS75", 1]])("%s kostar %s kr per rad", (type, price) => {
    expect(getRowPrice(type as string)).toBe(price);
  });
  it("V75 kostar 60 öre från 2026-11-28 och 50 öre före", () => {
    expect(getRowPrice("V75", "2026-11-28")).toBe(0.6);
    expect(getRowPrice("V75", "2026-12-05")).toBe(0.6);
    expect(getRowPrice("V75", "2026-11-27")).toBe(0.5);
    expect(getRowPrice("V75", "2025-06-14")).toBe(0.5);
    expect(getRowPrice("V85", "2026-06-13")).toBe(0.5);
  });
  it("V75-system med 1 260 rader kostar 756 kr", () => {
    expect(formatRowCost(1260, "V75")).toBe("756 kr");
  });
  it("V65-system med 48 rader kostar 48 kr", () => {
    expect(formatRowCost(48, "V65")).toBe("48 kr");
  });
});
