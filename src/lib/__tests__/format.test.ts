import { describe, expect, it } from "vitest";
import { formatBRL, getErrorMessage } from "@/lib/core/format";

describe("core format helpers", () => {
  describe("formatBRL", () => {
    it("formats positive, zero, negative, and thousands values in BRL", () => {
      expect(formatBRL(0)).toBe("R$ 0,00");
      expect(formatBRL(49.9)).toBe("R$ 49,90");
      expect(formatBRL(1234.5)).toBe("R$ 1.234,50");
      expect(formatBRL(-15.5)).toBe("-R$ 15,50");
    });

    it("guards against NaN and Infinity", () => {
      expect(formatBRL(Number.NaN)).toBe("R$ 0,00");
      expect(formatBRL(Number.POSITIVE_INFINITY)).toBe("R$ 0,00");
    });
  });

  describe("getErrorMessage", () => {
    it("extracts messages from Error instances, strings, and objects with message", () => {
      expect(getErrorMessage(new Error("Falha no Supabase"))).toBe("Falha no Supabase");
      expect(getErrorMessage("Timeout de conexão")).toBe("Timeout de conexão");
      expect(getErrorMessage({ message: "Permissão negada pela RLS" })).toBe(
        "Permissão negada pela RLS",
      );
    });

    it("returns the fallback when the error has no usable message", () => {
      expect(getErrorMessage(new Error(""))).toBe("Erro inesperado");
      expect(getErrorMessage("   ", "Erro customizado")).toBe("Erro customizado");
      expect(getErrorMessage({ code: 500 }, "Erro customizado")).toBe("Erro customizado");
      expect(getErrorMessage(null)).toBe("Erro inesperado");
      expect(getErrorMessage(undefined, "Fallback")).toBe("Fallback");
    });
  });
});
