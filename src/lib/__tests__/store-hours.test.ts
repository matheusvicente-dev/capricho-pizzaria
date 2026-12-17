import { describe, expect, it } from "vitest";
import {
  buildStoreAvailabilityUpdate,
  localDateKey,
  checkStoreAvailability,
  isCouponsEnabled,
  validateAndCalculateCoupon,
} from "@/lib/store/store-hours";
import type { StoreSettings } from "@/data/queries";
import { normalizeBrPhone } from "@/lib/core/format";

function makeSettings(overrides: Partial<StoreSettings> = {}): StoreSettings {
  return {
    id: 1,
    is_open: true,
    whatsapp_number: "12997739886",
    delivery_fee: 5,
    opening_hours: "Terça a Domingo das 18h às 23:30h",
    promo_banner_active: false,
    promo_banner_image_url: null,
    promo_banner_link: null,
    promo_popup_active: true,
    promo_popup_title: null,
    promo_popup_discount: "10% OFF",
    promo_popup_code: "CAPRICHO10",
    promo_popup_description: null,
    combo_active: false,
    combo_title: null,
    combo_description: null,
    combo_price: null,
    combo_image_url: null,
    auto_hours_enabled: true,
    open_time: "18:00",
    close_time: "23:30",
    closed_days: [1],
    ...overrides,
  };
}

describe("store-hours", () => {
  describe("checkStoreAvailability", () => {
    it("returns closed when manual is_open toggle is false", () => {
      const settings = makeSettings({ is_open: false });
      const tuesday20h = new Date(2026, 10, 24, 20, 0, 0); // Tuesday

      const res = checkStoreAvailability(settings, tuesday20h);
      expect(res.isOpen).toBe(false);
      expect(res.reason).toContain("Fechada no momento");
    });

    it("returns closed on configured closedDays", () => {
      const settings = makeSettings({ closed_days: [1] });
      const monday20h = new Date(2026, 10, 23, 20, 0, 0); // Monday = 1

      const res = checkStoreAvailability(settings, monday20h);
      expect(res.isOpen).toBe(false);
      expect(res.reason).toContain("Segunda-feira");
    });

    it("returns open inside regular open window and closed outside it", () => {
      const settings = makeSettings({ open_time: "18:00", close_time: "23:30", closed_days: [1] });
      const tuesdayOpen = new Date(2026, 10, 24, 20, 15, 0);
      const tuesdayEarly = new Date(2026, 10, 24, 17, 30, 0);
      const tuesdayLate = new Date(2026, 10, 24, 23, 45, 0);

      expect(checkStoreAvailability(settings, tuesdayOpen).isOpen).toBe(true);
      expect(checkStoreAvailability(settings, tuesdayEarly).isOpen).toBe(false);
      expect(checkStoreAvailability(settings, tuesdayLate).isOpen).toBe(false);
    });

    it("handles midnight wrap-around schedules (e.g., 18:00 to 01:00)", () => {
      const settings = makeSettings({ open_time: "18:00", close_time: "01:00", closed_days: [] });

      expect(checkStoreAvailability(settings, new Date(2026, 10, 24, 22, 30, 0)).isOpen).toBe(true);
      expect(checkStoreAvailability(settings, new Date(2026, 10, 25, 0, 30, 0)).isOpen).toBe(true);
      expect(checkStoreAvailability(settings, new Date(2026, 10, 25, 1, 1, 0)).isOpen).toBe(false);
      expect(checkStoreAvailability(settings, new Date(2026, 10, 25, 17, 59, 0)).isOpen).toBe(
        false,
      );
    });

    it("forces store open regardless of closed days or outside hours when manualOverride is open", () => {
      const settings = makeSettings({
        is_open: true,
        auto_hours_enabled: true,
        open_time: "18:00",
        close_time: "23:30",
        closed_days: [1],
        site_media: { manualOverride: "open", manualOverrideDate: "2026-11-23" },
      });

      const mondayAfternoon = new Date(2026, 10, 23, 14, 0, 0); // Monday closed day + early hour
      const res = checkStoreAvailability(settings, mondayAfternoon);
      expect(res.isOpen).toBe(true);
      expect(res.manualOverride).toBe("open");
      expect(res.reason).toContain("Aberta manualmente");
    });

    it("forces store closed regardless of open hours when manualOverride is closed or is_open is false", () => {
      const settings = makeSettings({
        is_open: true,
        auto_hours_enabled: true,
        open_time: "18:00",
        close_time: "23:30",
        closed_days: [1],
        site_media: { manualOverride: "closed", manualOverrideDate: "2026-11-24" },
      });

      const tuesday20h = new Date(2026, 10, 24, 20, 0, 0);
      const res = checkStoreAvailability(settings, tuesday20h);
      expect(res.isOpen).toBe(false);
      expect(res.manualOverride).toBe("closed");
    });

    it("ignores a manual override from a previous day and follows auto hours again", () => {
      const settings = makeSettings({
        is_open: false,
        auto_hours_enabled: true,
        open_time: "18:00",
        close_time: "23:30",
        closed_days: [1],
        site_media: { manualOverride: "closed", manualOverrideDate: "2026-11-24" },
      });
      const wednesday20h = new Date(2026, 10, 25, 20, 0, 0);
      expect(localDateKey(wednesday20h)).toBe("2026-11-25");
      const res = checkStoreAvailability(settings, wednesday20h);
      expect(res.isOpen).toBe(true);
      expect(res.manualOverride).toBe(null);

      const forcedOpen = makeSettings({
        auto_hours_enabled: true,
        open_time: "18:00",
        close_time: "23:30",
        closed_days: [1],
        site_media: { manualOverride: "open", manualOverrideDate: "2026-11-23" },
      });
      // Aberta à força na segunda; terça 3h deve voltar a estar fechada.
      expect(checkStoreAvailability(forcedOpen, new Date(2026, 10, 24, 3, 0, 0)).isOpen).toBe(
        false,
      );
    });

    it("builds store availability updates for open, closed, and auto actions", () => {
      const autoSettings = makeSettings({
        auto_hours_enabled: true,
        site_media: { galleryActive: false },
      });
      const day = new Date(2026, 10, 24, 20, 0, 0);

      expect(buildStoreAvailabilityUpdate(autoSettings, "open", day)).toEqual({
        is_open: true,
        site_media: {
          galleryActive: false,
          manualOverride: "open",
          manualOverrideDate: "2026-11-24",
        },
      });
      expect(buildStoreAvailabilityUpdate(autoSettings, "closed", day)).toEqual({
        is_open: false,
        site_media: {
          galleryActive: false,
          manualOverride: "closed",
          manualOverrideDate: "2026-11-24",
        },
      });
      expect(buildStoreAvailabilityUpdate(autoSettings, "auto", day)).toEqual({
        is_open: true,
        site_media: {
          galleryActive: false,
          manualOverride: null,
          manualOverrideDate: "2026-11-24",
        },
      });

      const manualSettings = makeSettings({ auto_hours_enabled: false });
      expect(buildStoreAvailabilityUpdate(manualSettings, "open", day)).toEqual({
        is_open: true,
        site_media: { manualOverride: null, manualOverrideDate: "2026-11-24" },
      });
    });
  });

  describe("validateAndCalculateCoupon", () => {
    it("rejects empty, unknown, and removed WhatsApp VOLTA10 coupons", () => {
      const settings = makeSettings();
      expect(validateAndCalculateCoupon("   ", 100, settings).valid).toBe(false);
      expect(validateAndCalculateCoupon("INVALIDO", 100, settings).valid).toBe(false);
      expect(validateAndCalculateCoupon("VOLTA10", 100, settings).valid).toBe(false);
    });

    it("rejects all coupons when couponsEnabled is false or popup is inactive", () => {
      const disabledSettings = makeSettings({
        site_media: { couponsEnabled: false },
      });
      expect(isCouponsEnabled(disabledSettings)).toBe(false);
      const disabledRes = validateAndCalculateCoupon("CAPRICHO10", 100, disabledSettings);
      expect(disabledRes.valid).toBe(false);
      expect(disabledRes.message).toContain("desativados");

      const popupOffSettings = makeSettings({ promo_popup_active: false });
      expect(validateAndCalculateCoupon("CAPRICHO10", 100, popupOffSettings).valid).toBe(false);
    });

    it("calculates percentage discount for active popup coupon", () => {
      const settings = makeSettings({
        promo_popup_active: true,
        promo_popup_code: "PIZZA15",
        promo_popup_discount: "15% OFF",
      });

      const custom = validateAndCalculateCoupon("pizza15", 120, settings);
      expect(custom.valid).toBe(true);
      expect(custom.code).toBe("PIZZA15");
      expect(custom.discountAmount).toBe(18);
    });

    it("calculates fixed R$ discount and caps at subtotal", () => {
      const settings = makeSettings({
        promo_popup_active: true,
        promo_popup_code: "DESC20",
        promo_popup_discount: "R$ 20,00",
      });

      const normal = validateAndCalculateCoupon("DESC20", 75, settings);
      expect(normal.valid).toBe(true);
      expect(normal.discountAmount).toBe(20);

      const capped = validateAndCalculateCoupon("DESC20", 15, settings);
      expect(capped.valid).toBe(true);
      expect(capped.discountAmount).toBe(15);
    });

    it("normalizes Brazilian phone numbers by stripping formatting and optional country code 55", () => {
      expect(normalizeBrPhone("(12) 99773-9886")).toBe("12997739886");
      expect(normalizeBrPhone("+55 (12) 99773-9886")).toBe("12997739886");
      expect(normalizeBrPhone("551133445566")).toBe("1133445566");
      expect(normalizeBrPhone("55991234567")).toBe("55991234567");
    });
  });
});
