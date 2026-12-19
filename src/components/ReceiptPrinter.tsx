"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { FiChevronDown, FiRotateCcw, FiScissors } from "react-icons/fi";

const tearDistance = 44;

export default function ReceiptPrinter({ children }: { children: ReactNode }) {
  const [detached, setDetached] = useState(false);
  const [pull, setPull] = useState(0);
  const startY = useRef<number | null>(null);

  function startPull(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    startY.current = event.clientY;
  }

  function resetPull() {
    startY.current = null;
    setPull(0);
  }

  function movePaper(event: PointerEvent<HTMLDivElement>) {
    if (startY.current === null || !event.isPrimary) return;
    const distance = Math.max(0, event.clientY - startY.current);
    if (distance >= tearDistance) {
      resetPull();
      setDetached(true);
    } else {
      setPull(distance);
    }
  }

  return (
    <div className="receipt-printer" data-detached={detached}>
      <div className="receipt-machine">
        <span className="receipt-machine-status" role="status">
          {detached ? "Receipt detached" : "Receipt printer"}
        </span>
        <button
          type="button"
          className="receipt-feed-action"
          onClick={() => {
            resetPull();
            setDetached(!detached);
          }}
        >
          {detached ? (
            <FiRotateCcw aria-hidden="true" />
          ) : (
            <FiScissors aria-hidden="true" />
          )}
          {detached ? "Feed another copy" : "Tear off receipt"}
        </button>
      </div>
      <div className="receipt-feed">
        <div
          className="receipt-sheet"
          style={pull ? { translate: `0 ${pull}px` } : undefined}
        >
          {!detached && (
            <div
              className="receipt-grip"
              aria-hidden="true"
              onPointerDown={startPull}
              onPointerMove={movePaper}
              onPointerUp={resetPull}
              onLostPointerCapture={resetPull}
              onPointerCancel={resetPull}
            >
              <FiChevronDown /> Pull down to tear
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
