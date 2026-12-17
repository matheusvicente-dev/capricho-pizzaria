import { describe, expect, it } from "vitest";
import {
  isBannerVisibleNow,
  parseBanners,
  type PromoBanner,
  type StoreSettings,
} from "@/data/queries";

function makeSettings(overrides: Partial<StoreSettings> = {}): StoreSettings {
  return {
    id: 1,
    is_open: true,
    whatsapp_number: "5512997739886",
    delivery_fee: 5,
    opening_hours: "Terça a Domingo das 18h às 23:30h",
    promo_banner_active: true,
    promo_banner_image_url: null,
    promo_banner_link: null,
    promo_popup_active: false,
    promo_popup_title: null,
    promo_popup_discount: null,
    promo_popup_code: null,
    promo_popup_description: null,
    combo_active: false,
    combo_title: null,
    combo_description: null,
    combo_price: null,
    combo_image_url: null,
    ...overrides,
  };
}

function makeBanner(overrides: Partial<PromoBanner> = {}): PromoBanner {
  return {
    id: "b1",
    title: "Quarta da Pizza",
    image_url: "https://cdn.example.com/banner.jpg",
    link: "#cardapio-completo",
    active: true,
    days: [],
    start_date: null,
    end_date: null,
    ...overrides,
  };
}

describe("banners scheduling", () => {
  it("parses schedule fields from store_settings JSON and normalizes days", () => {
    const settings = makeSettings({
      promo_banner_image_url: JSON.stringify([
        {
          id: "b_wed",
          title: "Quarta Especial",
          image_url: "https://cdn.example.com/q.jpg",
          link: "#cardapio-completo",
          active: true,
          days: [5, 3, 3, 99, -1],
          start_date: " 2026-11-20 ",
          end_date: "2026-11-30",
        },
      ]),
    });

    const parsed = parseBanners(settings);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].days).toEqual([3, 5]);
    expect(parsed[0].start_date).toBe("2026-11-20");
    expect(parsed[0].end_date).toBe("2026-11-30");
  });

  it("checks active flag, image presence, weekday filter, and start/end dates", () => {
    const wednesday = new Date(2026, 10, 25, 20, 0, 0); // 2026-11-25 = Wednesday (3)
    const thursday = new Date(2026, 10, 26, 20, 0, 0); // 2026-11-26 = Thursday (4)

    expect(isBannerVisibleNow(makeBanner({ active: false }), wednesday)).toBe(false);
    expect(isBannerVisibleNow(makeBanner({ image_url: "" }), wednesday)).toBe(false);

    // Specific weekday (Wednesday only)
    const wedOnly = makeBanner({ days: [3] });
    expect(isBannerVisibleNow(wedOnly, wednesday)).toBe(true);
    expect(isBannerVisibleNow(wedOnly, thursday)).toBe(false);

    // Date range boundaries (inclusive)
    const ranged = makeBanner({ start_date: "2026-11-25", end_date: "2026-11-26" });
    expect(isBannerVisibleNow(ranged, new Date(2026, 10, 24, 23, 59, 0))).toBe(false);
    expect(isBannerVisibleNow(ranged, wednesday)).toBe(true);
    expect(isBannerVisibleNow(ranged, thursday)).toBe(true);
    expect(isBannerVisibleNow(ranged, new Date(2026, 10, 27, 0, 1, 0))).toBe(false);

    // Combined weekday + date range
    const combined = makeBanner({
      days: [3],
      start_date: "2026-11-20",
      end_date: "2026-11-30",
    });
    expect(isBannerVisibleNow(combined, wednesday)).toBe(true);
    expect(isBannerVisibleNow(combined, thursday)).toBe(false);
  });
});
