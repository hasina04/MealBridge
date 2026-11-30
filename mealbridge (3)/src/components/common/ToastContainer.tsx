import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;
        const borderClass =
          toast.type === 'error'
            ? 'border-[#C2410C]/40 bg-[#FAF6EA]'
            : toast.type === 'success'
              ? 'border-[#173D30]/30 bg-[#FAF6EA]'
              : 'border-[#252820]/20 bg-[#FAF6EA]';
        const iconColor =
          toast.type === 'error'
            ? 'text-[#C2410C]'
            : toast.type === 'success'
              ? 'text-[#173D30]'
              : 'text-[#252820]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto border ${borderClass} rounded-xl p-4 shadow-lg flex items-start gap-3 transition-transform duration-150`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#252820]">{toast.title}</p>
              {toast.message && (
                <p className="text-xs text-[#252820]/75 mt-0.5 leading-relaxed">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss message"
              className="text-[#252820]/50 hover:text-[#252820] p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
