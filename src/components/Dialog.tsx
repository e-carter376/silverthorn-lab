import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import "./Dialog.css";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** A native modal, which handles focus, Escape and hiding the page behind it. */
export function Dialog({ open, onClose, label, className, style, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      element.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={className}
      style={style}
      aria-label={label}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Browsers force the dialog shut on a second Escape, without asking first.
      onClose={() => {
        if (open) onClose();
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
