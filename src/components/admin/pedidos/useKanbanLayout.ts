import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ShowToastFn } from "@/components/admin/pedidos/shared";

const KANBAN_COL_IDS: readonly string[] = [
  "recebido",
  "preparando",
  "pronto",
  "em_entrega",
  "entregue",
];

const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
  recebido: 320,
  preparando: 320,
  pronto: 320,
  em_entrega: 320,
  entregue: 320,
};

const MIN_COL_WIDTH = 200;
const MAX_COL_WIDTH = 680;
const STORAGE_KEY_COL_WIDTHS = "capricho_kanban_col_widths";
const STORAGE_KEY_COL_MODE = "capricho_kanban_col_mode";
const STORAGE_KEY_HIDE_COMPLETED = "capricho_hide_completed_col";

export function useKanbanLayout(viewMode: "kanban" | "table", showToast: ShowToastFn) {
  const [columnWidthMode, setColumnWidthMode] = useState<"custom" | "auto">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY_COL_MODE);
      if (saved === "auto" || saved === "custom") return saved;
    }
    return "custom";
  });

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_COL_WIDTHS);
        if (saved) {
          const parsed = JSON.parse(saved);
          return { ...DEFAULT_COLUMN_WIDTHS, ...parsed };
        }
      } catch (e) {
        console.warn("Erro ao ler larguras do localStorage", e);
      }
    }
    return DEFAULT_COLUMN_WIDTHS;
  });

  const [hideCompletedColumn, setHideCompletedColumn] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(STORAGE_KEY_HIDE_COMPLETED) === "true";
    }
    return false;
  });

  const [isKdsFullscreen, setIsKdsFullscreen] = useState(false);

  const toggleCompletedColumn = useCallback(() => {
    setHideCompletedColumn((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_HIDE_COMPLETED, String(next));
      }
      return next;
    });
  }, []);

  const activeColIds = useMemo<string[]>(
    () =>
      hideCompletedColumn ? KANBAN_COL_IDS.filter((k) => k !== "entregue") : [...KANBAN_COL_IDS],
    [hideCompletedColumn],
  );

  const kanbanRowRef = useRef<HTMLDivElement | null>(null);

  const [resizingCol, setResizingCol] = useState<{
    id: string;
    side: "left" | "right";
    startX: number;
    initialWidths: Record<string, number>;
  } | null>(null);

  const getAvailableKanbanWidth = useCallback(
    (colsCount = activeColIds.length) => {
      const gapTotal = Math.max(0, colsCount - 1) * 16 + (hideCompletedColumn ? 0 : 28);
      if (kanbanRowRef.current && kanbanRowRef.current.clientWidth > 0) {
        return Math.max(colsCount * MIN_COL_WIDTH, kanbanRowRef.current.clientWidth - gapTotal);
      }
      if (typeof window !== "undefined") {
        return Math.max(colsCount * MIN_COL_WIDTH, window.innerWidth - 320 - gapTotal);
      }
      return 1600;
    },
    [activeColIds.length, hideCompletedColumn],
  );

  const rebalanceColumnWidths = useCallback(
    (
      baseWidths: Record<string, number>,
      targetId: string,
      rawDelta: number,
      side: "left" | "right" = "right",
    ): Record<string, number> => {
      const cols = activeColIds;
      const avail = getAvailableKanbanWidth(cols.length);
      const minW = Math.min(MIN_COL_WIDTH, Math.floor(avail / cols.length) - 10);

      const curSum = cols.reduce((s, k) => s + (baseWidths[k] || 320), 0) || 1;
      const normalized: Record<string, number> = { ...baseWidths };
      cols.forEach((k) => {
        normalized[k] = Math.max(minW, Math.round(((baseWidths[k] || 320) / curSum) * avail));
      });
      const activeTarget = cols.includes(targetId) ? targetId : cols[0];
      const normDiff = avail - cols.reduce((s, k) => s + normalized[k], 0);
      normalized[activeTarget] = Math.max(minW, (normalized[activeTarget] || 320) + normDiff);

      if (rawDelta === 0) return normalized;

      const targetIdx = cols.indexOf(activeTarget);
      const otherCols = cols.filter((k) => k !== activeTarget);
      const preferredNeighbor =
        side === "left"
          ? cols[targetIdx - 1] || cols[targetIdx + 1]
          : cols[targetIdx + 1] || cols[targetIdx - 1];

      const orderedDonors = [
        ...(preferredNeighbor && preferredNeighbor !== activeTarget ? [preferredNeighbor] : []),
        ...otherCols.filter((k) => k !== preferredNeighbor),
      ];

      if (rawDelta > 0) {
        const maxGive = orderedDonors.reduce((s, k) => s + Math.max(0, normalized[k] - minW), 0);
        const actualGrow = Math.min(rawDelta, maxGive, MAX_COL_WIDTH - normalized[activeTarget]);
        if (actualGrow <= 0) return normalized;

        normalized[activeTarget] += actualGrow;
        let remainingToTake = actualGrow;
        for (const donor of orderedDonors) {
          if (remainingToTake <= 0) break;
          const canGive = Math.max(0, normalized[donor] - minW);
          const take = Math.min(canGive, remainingToTake);
          normalized[donor] -= take;
          remainingToTake -= take;
        }
      } else {
        const maxShrink = Math.max(0, normalized[activeTarget] - minW);
        const actualShrink = Math.min(-rawDelta, maxShrink);
        if (actualShrink <= 0) return normalized;

        normalized[activeTarget] -= actualShrink;
        const receiver = orderedDonors[0];
        if (receiver) {
          normalized[receiver] += actualShrink;
        }
      }

      const result: Record<string, number> = { ...baseWidths };
      cols.forEach((k) => {
        result[k] = Math.round(normalized[k]);
      });
      return result;
    },
    [activeColIds, getAvailableKanbanWidth],
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY_COL_WIDTHS, JSON.stringify(columnWidths));
        localStorage.setItem(STORAGE_KEY_COL_MODE, columnWidthMode);
      } catch (e) {
        console.warn("Erro ao salvar larguras", e);
      }
    }
  }, [columnWidths, columnWidthMode]);

  useEffect(() => {
    if (!resizingCol) return;

    const handleMouseMove = (e: MouseEvent) => {
      const delta =
        resizingCol.side === "right"
          ? e.clientX - resizingCol.startX
          : resizingCol.startX - e.clientX;
      setColumnWidths(
        rebalanceColumnWidths(resizingCol.initialWidths, resizingCol.id, delta, resizingCol.side),
      );
    };

    const handleMouseUp = () => {
      setResizingCol(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [resizingCol, rebalanceColumnWidths]);

  const startResizing = useCallback(
    (id: string, side: "left" | "right", e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setColumnWidthMode("custom");
      setResizingCol({
        id,
        side,
        startX: e.clientX,
        initialWidths: { ...columnWidths },
      });
    },
    [columnWidths],
  );

  const stepColumnWidth = useCallback(
    (id: string, delta: number) => {
      setColumnWidthMode("custom");
      setColumnWidths((prev) => rebalanceColumnWidths(prev, id, delta, "right"));
    },
    [rebalanceColumnWidths],
  );

  const resetColumnWidths = useCallback(() => {
    setColumnWidthMode("custom");
    const avail = getAvailableKanbanWidth(activeColIds.length);
    const equalW = Math.floor(avail / activeColIds.length);
    setColumnWidths((prev) => {
      const next: Record<string, number> = { ...prev };
      activeColIds.forEach((k) => {
        next[k] = equalW;
      });
      return next;
    });
    showToast(
      "Larguras Restauradas",
      "Todas as colunas voltaram ao tamanho padrão igualitário na tela.",
    );
  }, [activeColIds, getAvailableKanbanWidth, showToast]);

  useEffect(() => {
    const syncToContainer = () => {
      setColumnWidths((prev) => rebalanceColumnWidths(prev, "recebido", 0, "right"));
    };
    syncToContainer();
    window.addEventListener("resize", syncToContainer);
    return () => window.removeEventListener("resize", syncToContainer);
  }, [isKdsFullscreen, viewMode, hideCompletedColumn, rebalanceColumnWidths]);

  const toggleKdsFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsKdsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsKdsFullscreen(false);
      }
    } catch {
      setIsKdsFullscreen((prev) => !prev);
    }
  }, []);

  return {
    columnWidthMode,
    columnWidths,
    hideCompletedColumn,
    toggleCompletedColumn,
    activeColIds,
    kanbanRowRef,
    resizingCol,
    startResizing,
    stepColumnWidth,
    resetColumnWidths,
    isKdsFullscreen,
    toggleKdsFullscreen,
  };
}
