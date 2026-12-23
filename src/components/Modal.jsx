import { useEffect, useRef, useState } from "react";

export default function Modal({
  isOpen,
  onClose,
  children,
  size = "md",
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
  });

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setPosition({ x: 0, y: 0 });
    setDragging(false);

    dragRef.current = {
      active: false,
      startX: 0,
      startY: 0,
      initialX: 0,
      initialY: 0,
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    dialog.focus();
    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key !== "Tab") return;
      const controls = [...dialog.querySelectorAll(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]'
      )].filter((element) => element.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || (event.shiftKey ? document.activeElement === first || document.activeElement === dialog : document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    dialog.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.removeEventListener("keydown", handleKey);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePointerDown = (event) => {
    if (!event.target.closest("[data-drag-handle]")) return;

    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      initialX: position.x,
      initialY: position.y,
    };

    setDragging(true);
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current.active) return;

    const deltaX = event.clientX - dragRef.current.startX;
    const deltaY = event.clientY - dragRef.current.startY;

    setPosition({
      x: dragRef.current.initialX + deltaX,
      y: dragRef.current.initialY + deltaY,
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setDragging(false);
  };

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-5xl",
    full: "max-w-7xl",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 max-sm:items-end max-sm:p-0"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Beige details"
        tabIndex={-1}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `translate(${position.x}px, ${position.y}px)`,
          transition: dragging ? "none" : "transform 200ms ease",
        }}
        className={`relative w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden rounded-3xl max-sm:rounded-b-none bg-[#FFFDF9] shadow-2xl`}
      >
        {children}
      </div>
    </div>
  );
}