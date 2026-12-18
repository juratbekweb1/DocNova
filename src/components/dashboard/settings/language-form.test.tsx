import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageProvider } from "@/components/providers/language-provider";
import { LanguageForm } from "./language-form";

describe("LanguageForm", () => {
  it("shows the new Uzbek alphabet as the current choice", () => {
    render(
      <LanguageProvider initialLang="uz" initialUzScript="new">
        <LanguageForm />
      </LanguageProvider>
    );
    expect(screen.getByRole("combobox").textContent).toContain("Özbek (yangi imlo)");
  });

  it("shows the old spelling as plain O'zbek", () => {
    render(
      <LanguageProvider initialLang="uz" initialUzScript="old">
        <LanguageForm />
      </LanguageProvider>
    );
    expect(screen.getByRole("combobox").textContent).toContain("O'zbek");
  });
});
