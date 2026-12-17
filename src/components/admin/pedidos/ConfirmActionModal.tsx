import { AlertCircle } from "lucide-react";
import type { ConfirmActionConfig } from "./shared";

export interface ConfirmActionModalProps {
  config: ConfirmActionConfig;
  onClose: () => void;
}

export function ConfirmActionModal({ config, onClose }: ConfirmActionModalProps) {
  if (!config.isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[99998] flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-start gap-4">
          <div
            className={`p-3 rounded-xl shrink-0 ${
              config.variant === "danger"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
            }`}
          >
            <AlertCircle size={24} />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-white leading-snug">{config.title}</h3>
            <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{config.description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-800/80">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg text-xs font-semibold transition-colors border border-gray-800"
          >
            {config.cancelText || "Cancelar"}
          </button>
          <button
            type="button"
            onClick={config.onConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-lg transition-colors ${
              config.variant === "danger"
                ? "bg-rose-600 hover:bg-rose-700 shadow-rose-950/40"
                : "bg-amber-600 hover:bg-amber-700 shadow-amber-950/40"
            }`}
          >
            {config.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
