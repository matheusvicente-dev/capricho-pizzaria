import { AlertTriangle } from "lucide-react";
import type { DeleteConfirmState } from "./types";

interface DeleteConfirmModalProps {
  deleteConfirm: DeleteConfirmState | null;
  onClose: () => void;
}

export function DeleteConfirmModal({ deleteConfirm, onClose }: DeleteConfirmModalProps) {
  if (!deleteConfirm?.isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-sm bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-red-600/20 text-red-500 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={24} />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">{deleteConfirm.title}</h3>
        <p className="text-xs text-gray-400 mb-6">{deleteConfirm.description}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 text-xs font-semibold transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              deleteConfirm.onConfirm();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-md"
          >
            Confirmar Exclusão
          </button>
        </div>
      </div>
    </div>
  );
}
