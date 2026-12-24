import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import "./Dialog.css";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  className: string;
  style?: CSSProperties;
  /** Marks the dialog while it plays its way out. */
  closing?: boolean;
  children: ReactNode;
}

/** A native modal, which handles focus, Escape and hiding the page behind it. */
export function Dialog({ open, onClose, label, className, style, closing, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Before the first paint, so whatever is inside can already be measured.
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    element.showModal();
    element.focus();
    // Closing it, rather than only taking it off the page, gives focus back to where it was.
    return () => element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={className}
      style={style}
      aria-label={label}
      data-closing={closing || undefined}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Browsers force the dialog shut on a second Escape, without asking first.
      onClose={() => {
        if (open && !dialog.current?.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {children}
    </dialog>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="close" onClick={onClick} aria-label="Close">
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    </button>
  );
}
