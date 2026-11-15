"use client";
import { useEffect, useRef, ReactNode, useId } from "react";
export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="store-dialog"
    >
      <div className="flex items-start justify-between gap-4 mb-6">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close dialog"
          type="button"
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}
