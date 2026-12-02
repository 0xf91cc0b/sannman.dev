"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { loadPostHog } from "../lib/analytics";
import { applyPalette, paletteId, palettes } from "./palettes";

const themes = [null, ...palettes];
const wrap = (index: number) => (index + themes.length) % themes.length;
const monochromeName = "Graphite";
const shortcutStorageKey = "theme-picker-shortcut";
const builtInShortcuts = ["Alt+Shift+P", "Meta+Shift+T", "Control+Shift+T"];

function shortcutFromEvent(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey && !event.altKey) return null;
  // Option can turn event.key into a symbol on macOS. Use the physical key in that case.
  const key = /^[a-z0-9]$/i.test(event.key) ? event.key.toUpperCase()
    : /^(?:Key[A-Z]|Digit[0-9])$/.test(event.code) ? event.code.slice(-1) : null;
  if (!key) return null;
  return [event.ctrlKey && "Control", event.metaKey && "Meta", event.altKey && "Alt",
    event.shiftKey && "Shift", key].filter(Boolean).join("+");
}

export default function ThemePanel() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const activeCardRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState(0);
  const current = themes[preview];
  const currentName = current?.name ?? monochromeName;
  const [shortcut, setShortcut] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const shortcutLabel = (shortcut ?? builtInShortcuts[0]).split("+").map(key => {
    if (key === "Control") return "Ctrl";
    if (key === "Meta") return isMac ? "⌘" : "Meta";
    if (key === "Alt" && isMac) return "⌥";
    if (key === "Shift" && isMac) return "⇧";
    return key;
  }).join(isMac ? " " : " + ");

  function showPanel() {
    if (dialogRef.current?.open) return;
    setPreview(selected);
    dialogRef.current?.showModal();
    setOpen(true);
  }

  const selectTheme = useCallback((index: number) => {
    if (index === selected) return;
    const theme = themes[index];
    applyPalette(theme);
    setSelected(index);
    void loadPostHog()?.then(posthog => {
      posthog?.capture("theme_selected", { theme: theme?.name ?? monochromeName });
    });
  }, [selected]);

  function choose() {
    selectTheme(preview);
    dialogRef.current?.close();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(width > 820px) and (hover: hover) and (pointer: fine)");
    function applyDesktopTheme() {
      if (desktop.matches && dialogRef.current?.open) {
        selectTheme(preview);
      }
    }
    applyDesktopTheme();
    desktop.addEventListener("change", applyDesktopTheme);
    return () => desktop.removeEventListener("change", applyDesktopTheme);
  }, [open, preview, selectTheme]);

  useEffect(() => {
    if (open) activeCardRef.current?.focus({ preventScroll: true });
  }, [open, preview]);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    try {
      const saved = localStorage.getItem(shortcutStorageKey);
      if (saved && /^(?=Control|Meta|Alt)(?:Control\+)?(?:Meta\+)?(?:Alt\+)?(?:Shift\+)?[A-Z0-9]$/.test(saved)) {
        setShortcut(saved);
      }
    } catch { /* The picker also works when storage is unavailable. */ }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      const chord = shortcutFromEvent(event);
      if (!chord || !(shortcut ? chord === shortcut : builtInShortcuts.includes(chord))) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
          (target.isContentEditable || target.closest("input, textarea, select"))) return;
      event.preventDefault();
      if (dialogRef.current?.open) dialogRef.current.close();
      else triggerRef.current?.click();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcut]);

  return (
    <>
      <button ref={triggerRef} type="button" className="themeToggle" onClick={showPanel}
        aria-label="Choose theme" aria-haspopup="dialog" aria-expanded={open} aria-controls="theme-panel"
        aria-keyshortcuts={shortcut ?? builtInShortcuts.join(" ")}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />
        </svg>
      </button>
      <dialog id="theme-panel" className="themePanel" ref={dialogRef} aria-label="Choose a theme"
        onClose={event => {
          // The native close event can arrive after the shortcut has reopened the picker.
          if (event.currentTarget.open) return;
          setOpen(false);
          setRecording(false);
          triggerRef.current?.focus({ preventScroll: true });
        }}
        onClick={event => {
          if (event.target instanceof Element && !event.target.closest("button")) {
            event.currentTarget.close();
          }
        }}
        onKeyDown={event => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setPreview(index => wrap(index + (event.key === "ArrowLeft" ? -1 : 1)));
          } else if (event.key === "Enter" && event.target === dialogRef.current) {
            event.preventDefault();
            choose();
          }
        }}>
        {open && <>
          <button type="button" className="themeShortcut" title={`Change shortcut (${shortcutLabel})`}
            aria-label={recording ? undefined : `Change shortcut (${shortcutLabel})`}
            aria-pressed={recording} onClick={() => setRecording(!recording)} onBlur={() => setRecording(false)}
            onKeyDown={event => {
              if (!recording || event.key === "Tab") return;
              event.stopPropagation();
              event.preventDefault();
              if (event.key === "Escape") {
                setRecording(false);
                return;
              }
              if (event.repeat || event.nativeEvent.isComposing) return;
              const chord = shortcutFromEvent(event.nativeEvent);
              if (!chord) return;
              setShortcut(chord);
              setRecording(false);
              try { localStorage.setItem(shortcutStorageKey, chord); } catch { /* Use it for this visit. */ }
            }}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path strokeLinecap="round" d="M6 9h1m3 0h1m3 0h1m3 0h.1M6 12h1m3 0h1m3 0h1m3 0h.1M8 15h8" />
            </svg>
            {recording && <span aria-live="polite">
              Press Ctrl, {isMac ? "Option or Command" : "Alt or Meta"} with a letter or number
            </span>}
          </button>
          <button type="button" className="themeClose" aria-label="Close theme picker" onClick={() => dialogRef.current?.close()}>
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m5 5 10 10m0-10L5 15" />
            </svg>
          </button>
          <div className="galleryStage"
            onPointerDown={() => { swiped.current = false; }}
            onTouchStart={event => {
              const { clientX: x, clientY: y } = event.touches[0];
              touchStart.current = { x, y };
              swiped.current = false;
            }}
            onTouchEnd={event => {
              const start = touchStart.current;
              if (!start) return;
              touchStart.current = null;
              const dx = event.changedTouches[0].clientX - start.x;
              const dy = event.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
                swiped.current = true;
                setPreview(index => wrap(index + (dx < 0 ? 1 : -1)));
              }
            }}
            onClickCapture={event => {
              if (swiped.current && event.detail > 0) {
                event.stopPropagation();
                swiped.current = false;
              }
            }}
            onTouchCancel={() => { touchStart.current = null; }}>
            {[-2, -1, 0, 1, 2].map(depth => {
              const index = wrap(preview + depth);
              const palette = themes[index];
              const id = palette ? paletteId(palette) : "graphite";
              const name = palette?.name ?? monochromeName;
              return (
                <button key={id} type="button" className="galleryCard" data-depth={depth}
                  ref={depth === 0 ? activeCardRef : undefined}
                  style={{ "--preview-accent": palette?.colors[palette.accent] ?? "#b5b5bf" } as CSSProperties}
                  tabIndex={depth === 0 ? 0 : -1} aria-label={depth === 0 ? `Apply ${name}` : `Preview ${name}`}
                  onClick={() => depth === 0 ? choose() : setPreview(index)}>
                  <picture>
                    <source media="(max-width: 520px)" srcSet={`/previews/phone/${id}.webp`} width={390} height={844} />
                    <source media="(max-width: 820px)" srcSet={`/previews/tablet/${id}.webp`} width={768} height={768} />
                    <img src={`/previews/${id}.webp`} alt="" width={1024} height={576} draggable={false} />
                  </picture>
                </button>
              );
            })}
          </div>
          <div className="galleryCaption">
            <h2 aria-live="polite" aria-atomic="true">{currentName}</h2>
          </div>
          <button type="button" className="galleryArrow prev" aria-label="Previous theme"
            onClick={() => setPreview(index => wrap(index - 1))}>‹</button>
          <button type="button" className="galleryArrow next" aria-label="Next theme"
            onClick={() => setPreview(index => wrap(index + 1))}>›</button>
        </>}
      </dialog>
    </>
  );
}
