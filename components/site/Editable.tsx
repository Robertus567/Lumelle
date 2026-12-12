"use client";
import { createContext, useContext, useLayoutEffect, useRef } from "react";

/**
 * Teks website yang bisa diedit langsung di kanvas editor.
 * Di website publik (tanpa EditScope) komponen ini hanya merender teks biasa.
 */
type Scope = {
  blockId: string;
  selected: boolean;
  onChange: (blockId: string, key: string, value: string) => void;
  onFocusField: (blockId: string, key: string) => void;
};

const Ctx = createContext<Scope | null>(null);

export function EditScope({ value, children }: { value: Scope; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

type Tag = "span" | "p" | "h1" | "h2" | "h3" | "blockquote" | "figcaption" | "div";

export function T({
  k,
  v,
  as = "span",
  className,
  style,
  multiline,
  placeholder = "Ketik di sini…",
}: {
  k: string;
  v: string;
  as?: Tag;
  className?: string;
  style?: React.CSSProperties;
  multiline?: boolean;
  placeholder?: string;
}) {
  const scope = useContext(Ctx);
  if (!scope) {
    const Plain = as;
    return v ? (
      <Plain className={className} style={style}>
        {v}
      </Plain>
    ) : null;
  }
  return <EditableText scope={scope} k={k} v={v} as={as} className={className} style={style} multiline={multiline} placeholder={placeholder} />;
}

function EditableText({
  scope,
  k,
  v,
  as,
  className,
  style,
  multiline,
  placeholder,
}: {
  scope: Scope;
  k: string;
  v: string;
  as: Tag;
  className?: string;
  style?: React.CSSProperties;
  multiline?: boolean;
  placeholder: string;
}) {
  const ref = useRef<HTMLElement>(null);
  // Sinkron dari luar (mis. diketik di sidebar) tanpa mengganggu posisi kursor saat sedang mengetik di sini
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.innerText !== v) el.innerText = v;
  }, [v]);
  const Comp = as as React.ElementType;
  return (
    <Comp
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-label={placeholder}
      aria-multiline={multiline ? true : undefined}
      data-placeholder={placeholder}
      data-edit-field={`${scope.blockId}:${k}`}
      className={`lm-editable ${className ?? ""}`}
      style={style}
      onFocus={() => scope.onFocusField(scope.blockId, k)}
      onInput={(e: React.FormEvent<HTMLElement>) => {
        const max = multiline ? 600 : 140;
        let t = e.currentTarget.innerText.replace(/ /g, " ");
        if (!multiline) t = t.replace(/\n+/g, " ");
        if (t.length > max) {
          t = t.slice(0, max);
          e.currentTarget.innerText = t;
        }
        scope.onChange(scope.blockId, k, t === "\n" ? "" : t);
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === "Enter" && !multiline) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === "Escape") e.currentTarget.blur();
        e.stopPropagation();
      }}
      onPaste={(e: React.ClipboardEvent<HTMLElement>) => {
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        document.execCommand("insertText", false, multiline ? text : text.replace(/\s*\n\s*/g, " "));
      }}
      onClick={(e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        scope.onFocusField(scope.blockId, k);
      }}
    />
  );
}
