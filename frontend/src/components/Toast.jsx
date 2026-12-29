import { AlertCircle, Check, X } from "lucide-react";

export default function Toast({ toast, onClose }) {
  const isOpen = Boolean(toast);
  const isSuccess = toast?.ok !== false;

  return (
    <div
      role="status"
      className={[
        "fixed right-4 bottom-4 z-50 flex w-[min(360px,calc(100vw-32px))] items-start gap-3 rounded-2xl border-l-8 bg-input-bg p-4 text-cocoa shadow-[0_14px_40px_#3b231455] transition-all duration-300",
        isSuccess ? "border-brand" : "border-danger",
        isOpen ? "visible translate-y-0 opacity-100" : "invisible translate-y-[160%] opacity-0",
      ].join(" ")}
    >
      <span
        className={[
          "grid h-8 w-8 flex-none place-items-center rounded-full text-white",
          isSuccess ? "bg-brand" : "bg-danger",
        ].join(" ")}
      >
        {isSuccess ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
      </span>
      <div className="flex-1">
        {toast?.title && <b className="block">{toast.title}</b>}
        {toast?.message && <p className="mt-1 text-sm">{toast.message}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="cursor-pointer border-0 bg-transparent p-0 text-cocoa hover:opacity-70"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
