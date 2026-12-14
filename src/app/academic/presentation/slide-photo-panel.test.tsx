import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import PresentationGeneratorPage from "./page";
import { fileToSlideImage } from "@/lib/academic/slide-image-client";

vi.mock("next/navigation", () => ({
  usePathname: () => "/academic/presentation",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const SITE_PHOTO = "https://upload.wikimedia.org/thumb/solar.jpg";

const mockFetch = vi.fn(async (url: string | URL | Request) => {
  if (String(url).includes("/api/academic/presentation")) {
    return new Response(
      JSON.stringify({
        success: true,
        slides: [
          {
            slideNumber: 1,
            type: "title",
            title: "Quyosh energetikasi",
            bulletPoints: ["Birinchi tezis", "Ikkinchi tezis"],
            speakerNotes: "Nutq",
            image: {
              url: SITE_PHOTO,
              width: 1024,
              height: 683,
              credit: "Wikimedia Commons",
              source: "wikimedia",
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
  return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
});

async function generateDeck() {
  render(<PresentationGeneratorPage />);
  fireEvent.change(screen.getByPlaceholderText(/Raqamli iqtisodiyot sharoitida bank/i), {
    target: { value: "Quyosh energetikasi" },
  });
  fireEvent.submit(
    screen.getByPlaceholderText(/Raqamli iqtisodiyot sharoitida bank/i).closest("form")!
  );
  await screen.findByText("Slayd rasmi:");
}

/** The slide canvases (all-slides view + single view) of the first slide. */
function slideCanvases() {
  return screen.queryAllByRole("img", { name: /1-slayd: Quyosh energetikasi/ });
}

describe("Slide photo panel", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("explains what the section choice is for", () => {
    render(<PresentationGeneratorPage />);
    expect(screen.getByText("Slaydlar qaysi ishning himoyasi uchun?")).toBeInTheDocument();
  });

  it("moves the photo, removes it and brings the site's photo back", async () => {
    await generateDeck();

    // The slide is drawn on a canvas, like the exported file.
    expect(slideCanvases().length).toBeGreaterThan(0);

    // Default: photo on the right; the new layouts offer left or right only.
    const right = screen.getByRole("radio", { name: "O‘ngda" });
    expect(right).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("radio", { name: "Matn tagida" })).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: "Chapda" }));
    expect(screen.getByRole("radio", { name: "Chapda" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "O‘ngda" })).toHaveAttribute("aria-checked", "false");

    // No photo, then the site's photo back.
    fireEvent.click(screen.getByRole("button", { name: /Rasmsiz/i }));
    await waitFor(() =>
      expect(screen.queryByRole("radiogroup", { name: "Rasm joylashuvi" })).toBeNull()
    );
    fireEvent.click(screen.getByRole("button", { name: /Avtomatik rasm/i }));
    await waitFor(() =>
      expect(screen.getByRole("radiogroup", { name: "Rasm joylashuvi" })).toBeInTheDocument()
    );
    expect(screen.queryByRole("button", { name: /Avtomatik rasm/i })).toBeNull();
  });

  it("opens the device picker from 'O'z rasmimni qo'yish' and rejects non-images", async () => {
    await generateDeck();
    const input = document.querySelector<HTMLInputElement>(
      'input[type="file"][accept="image/*"][aria-hidden="true"]'
    );
    expect(input).not.toBeNull();
    const clickSpy = vi.spyOn(input!, "click");
    fireEvent.click(screen.getByRole("button", { name: /O'z rasmimni qo'yish/i }));
    expect(clickSpy).toHaveBeenCalled();

    const notAnImage = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(input!, { target: { files: [notAnImage] } });
    // Not an image: the site's photo stays (so there is nothing to bring back).
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole("radiogroup", { name: "Rasm joylashuvi" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Avtomatik rasm/i })).toBeNull();
  });

  it("fileToSlideImage refuses files that are not pictures", async () => {
    await expect(
      fileToSlideImage(new File(["hello"], "notes.txt", { type: "text/plain" }))
    ).rejects.toThrow(/Faqat rasm faylini tanlang/);
  });
});
