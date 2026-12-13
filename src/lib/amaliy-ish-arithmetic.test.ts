import { describe, expect, it } from "vitest";
import { evaluateArithmetic, fixArithmeticLine, propagateFixes } from "./amaliy-ish-arithmetic";
import { fixProblemArithmetic } from "./amaliy-ish-topic";

describe("evaluateArithmetic", () => {
  it("handles Uzbek decimals, ×, ÷, roots and squares", () => {
    expect(evaluateArithmetic("1234 / √(1300 × 1180)")).toBeCloseTo(0.9964, 3);
    expect(evaluateArithmetic("2,5 × 4 + 3²")).toBe(19);
    expect(evaluateArithmetic("1 250 000 ÷ 250")).toBe(5000);
    expect(evaluateArithmetic("-(10 − 4) / 3")).toBe(-2);
  });
  it("refuses anything with letters or units", () => {
    expect(evaluateArithmetic("Σxy / n")).toBeNull();
    expect(evaluateArithmetic("120 so'm")).toBeNull();
    expect(evaluateArithmetic("100%")).toBeNull();
  });
});

describe("fixArithmeticLine", () => {
  it("fixes a wrong correlation and keeps the comma", () => {
    const res = fixArithmeticLine("r = Σxy / √(Σx² × Σy²) = 1234 / √(1300 × 1180) = 0,86");
    expect(res.line).toBe("r = Σxy / √(Σx² × Σy²) = 1234 / √(1300 × 1180) = 0,996");
    expect(res.fixes).toEqual([{ from: "0,86", to: "0,996" }]);
  });
  it("leaves right answers and rounding alone", () => {
    for (const line of [
      "E = (ΔQ/Q) / (ΔP/P) = 0,2 / 0,1 = 2",
      "Σx = 10 + 20 + 30 = 60, Σy = 5 + 6 = 11",
      "x̄ = 1000 / 3 = 333,33 so'm",
      "k = 7 / 3 ≈ 2,3",
      "Daromad = P × Q",
    ]) {
      expect(fixArithmeticLine(line)).toEqual({ line, fixes: [] });
    }
  });
  it("keeps units after a fixed number", () => {
    expect(fixArithmeticLine("TR = 1 200 × 15 = 17 000 so'm").line).toBe(
      "TR = 1 200 × 15 = 18000 so'm"
    );
  });
});

describe("propagateFixes", () => {
  it("replaces only the distinctive wrong value", () => {
    expect(
      propagateFixes("Korrelyatsiya r = 0,86, ya'ni 0,865 emas; 2 ta omil", [
        { from: "0,86", to: "0,996" },
      ])
    ).toBe("Korrelyatsiya r = 0,996, ya'ni 0,865 emas; 2 ta omil");
    expect(propagateFixes("2 ta omil", [{ from: "2", to: "3" }])).toBe("2 ta omil");
  });
});

describe("fixProblemArithmetic", () => {
  it("fixes the formula and the answer and interpretation that repeat it", () => {
    const problem = {
      number: 1,
      title: "1-MASALA",
      points: "2 BALL",
      condition: "Korrelyatsiya koeffitsiyentini toping",
      steps: [
        { heading: "1-bosqich", formulas: ["r = 1234 / √(1300 × 1180) = 0,86"] },
        { heading: "2-bosqich", items: ["r² = 0,86 × 0,86 = 0,74"] },
      ],
      answer: "r = 0,86",
      interpretation: "r = 0,86 kuchli bog'liqlikni bildiradi",
      recommendations: [],
    };
    const fixes = fixProblemArithmetic(problem);
    expect(fixes.length).toBeGreaterThan(0);
    expect(problem.steps[0].formulas?.[0]).toMatch(/= 0,996$/);
    expect(problem.steps[1].items?.[0]).toBe("r² = 0,996 × 0,996 = 0,992");
    expect(problem.answer).toBe("r = 0,996");
    expect(problem.interpretation).toContain("0,996");
  });
});
