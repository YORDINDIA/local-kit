import { useEffect, useRef } from "react";
import { ChevronDown, Download } from "lucide-react";
import type { ExportOption } from "./exportOptions";

interface ExportMenuProps {
  label: string;
  options: ExportOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (option: ExportOption) => void;
}

// Download menu for a finished tool run. Only options with real output are listed.
export function ExportMenu({ label, options, open, onOpenChange, onPick }: ExportMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) onOpenChange(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onOpenChange(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, onOpenChange]);

  return (
    <div className="export-menu" data-qa="tool-export" ref={rootRef}>
      <button className="btn btn--quiet btn--sm" onClick={() => onOpenChange(!open)} aria-expanded={open} aria-haspopup="menu">
        <Download size={14} /> {label} <ChevronDown size={13} />
      </button>
      {open && (
        <div className="menu-popover" role="menu">
          {options.map((option) => (
            <button
              key={option.key}
              className="menu-popover__item"
              role="menuitem"
              data-qa="tool-export-item"
              data-kind={option.kind}
              data-format={option.format}
              onClick={() => onPick(option)}
            >
              {option.label}<span>{option.detail}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
