import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";
import { LanguageProvider, useLanguage } from "./language-provider";

function TestComponent() {
  const { lang, setLang, t } = useLanguage();

  return (
    <>
      <div data-testid="lang">{lang}</div>
      <div>{t.login}</div>
      <button type="button" onClick={() => setLang("en")}>
        Switch to English
      </button>
    </>
  );
}

describe("LanguageProvider", () => {
  beforeEach(() => {
    document.cookie = "NEXT_LOCALE=uz; path=/; max-age=31536000; SameSite=Lax";
    localStorage.clear();
    document.documentElement.lang = "uz";
  });

  it("updates the html locale and persists selection when the language changes", () => {
    render(
      <LanguageProvider initialLang="uz">
        <TestComponent />
      </LanguageProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /switch to english/i }));

    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.cookie).toContain("NEXT_LOCALE=en");
    expect(localStorage.getItem("DocNova-lang")).toBe("en");
  });
});

function NewAlphabetProbe() {
  const { lang, uzScript, isNewUz, setLang, t } = useLanguage();
  return (
    <>
      <div data-testid="state">{`${lang}/${uzScript}/${isNewUz}`}</div>
      <div data-testid="help">{t.sidebarHelp}</div>
      <p data-testid="hard-coded">Hujjatni o‘qish va ishlash</p>
      <p data-testid="english" lang="en">
        English
      </p>
      <button type="button" onClick={() => setLang("uz", "new")}>
        New alphabet
      </button>
    </>
  );
}

describe("LanguageProvider new Uzbek alphabet", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("remembers the new alphabet and shows the interface in it", async () => {
    const { unmount } = render(
      <LanguageProvider initialLang="uz">
        <NewAlphabetProbe />
      </LanguageProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /new alphabet/i }));
    expect(screen.getByTestId("state").textContent).toBe("uz/new/true");
    expect(localStorage.getItem("DocNova-uz-script")).toBe("new");
    expect(document.cookie).toContain("NEXT_UZ_SCRIPT=new");
    unmount();
  });

  it("converts hard-coded text on the page but not text marked as English", async () => {
    render(
      <LanguageProvider initialLang="uz" initialUzScript="new">
        <NewAlphabetProbe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("help").textContent).toBe("Yordam va Qöllab-quvvatlaş");
    await waitFor(() =>
      expect(screen.getByTestId("hard-coded").textContent).toBe("Hujjatni öqiş va işlaş")
    );
    expect(screen.getByTestId("english").textContent).toBe("English");
  });
});
