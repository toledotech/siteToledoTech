"use client";

import { ChevronLeft, ChevronRight, Expand, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";

import { shotSize } from "@/config/projects";
import type { Messages } from "@/i18n/messages";

type Shot = { src: string; alt: string; caption: string };

const zoomLevels = [1, 1.5, 2, 3];
const control =
  "flex size-11 items-center justify-center rounded-md border border-border-strong bg-card text-foreground transition-[background-color,scale] duration-150 enabled:hover:bg-muted enabled:active:scale-[0.96] disabled:opacity-40";

/** Miniaturas que abrem em um diálogo no próprio site. Sem JavaScript, o link abre a imagem. */
export function LightboxGallery({ shots, labels }: { shots: Shot[]; labels: Messages["projectPage"]["lightbox"] }) {
  const [index, setIndex] = useState<number | null>(null);
  const [level, setLevel] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const swipe = useRef<{ x: number; moved: boolean }>({ x: 0, moved: false });
  const zoom = zoomLevels[level] ?? 1;
  const shot = index === null ? undefined : shots[index];

  function open(event: MouseEvent<HTMLAnchorElement>, position: number) {
    // Ctrl, Cmd ou Shift + clique continuam abrindo a imagem do jeito do navegador.
    if (event.ctrlKey || event.metaKey || event.shiftKey || !dialog.current?.showModal) return;

    event.preventDefault();
    opener.current = event.currentTarget;
    flushSync(() => {
      setIndex(position);
      setLevel(0);
    });
    dialog.current.showModal();
  }

  const close = () => dialog.current?.close();

  function closed() {
    setIndex(null);
    opener.current?.focus({ preventScroll: true });
  }

  function go(step: number) {
    setIndex((current) => (current === null ? current : (current + step + shots.length) % shots.length));
    setLevel(0);
  }

  function keys(event: KeyboardEvent<HTMLDialogElement>) {
    if (zoom === 1 && event.key === "ArrowLeft") go(-1);
    if (zoom === 1 && event.key === "ArrowRight") go(1);
    if (event.key !== "Tab") return;

    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), [tabindex='0']")];
    const first = focusable[0];
    const last = focusable.at(-1);
    const edge = event.shiftKey ? first : last;

    if (document.activeElement === edge || !focusable.includes(document.activeElement as HTMLElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  function backdrop(event: MouseEvent<HTMLDialogElement>) {
    if (swipe.current.moved) return;

    const target = event.target as HTMLElement;
    if (target.dataset.backdrop !== undefined) return close();
    if (!(target instanceof HTMLImageElement) || zoom !== 1) return;

    // A imagem é contida na área: clicar na sobra ao redor também fecha.
    const box = target.getBoundingClientRect();
    const scale = Math.min(box.width / shotSize.width, box.height / shotSize.height);
    const outsideX = Math.abs(event.clientX - (box.left + box.width / 2)) > (shotSize.width * scale) / 2;
    const outsideY = Math.abs(event.clientY - (box.top + box.height / 2)) > (shotSize.height * scale) / 2;
    if (outsideX || outsideY) close();
  }

  function swipeStart(event: PointerEvent) {
    swipe.current = { x: event.clientX, moved: false };
  }

  function swipeEnd(event: PointerEvent) {
    const distance = event.clientX - swipe.current.x;
    if (event.pointerType !== "touch" || zoom !== 1 || Math.abs(distance) < 50) return;

    swipe.current.moved = true;
    go(distance > 0 ? -1 : 1);
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        {shots.map((item, position) => (
          <figure key={item.src} className="flex flex-col gap-3 first:lg:col-span-2">
            <a href={item.src} onClick={(event) => open(event, position)} aria-haspopup="dialog" className="group relative overflow-hidden rounded-2xl shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <Image src={item.src} {...shotSize} alt={item.alt} sizes="(min-width: 64rem) 70rem, 100vw" className="h-auto w-full rounded-2xl outline-1 -outline-offset-1 outline-black/10" />
              <span aria-hidden="true" className="surface-dark absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-md border border-border-strong transition-[border-color] group-hover:border-cyan">
                <Expand className="size-5" />
              </span>
            </a>
            <figcaption className="text-sm text-muted-foreground">{item.caption}</figcaption>
          </figure>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label={labels.title}
        onClose={closed}
        onKeyDown={keys}
        onClick={backdrop}
        className="lightbox surface-dark fixed inset-0 m-0 size-full max-h-none max-w-none flex-col p-0 open:flex"
      >
        {shot ? (
          <>
            <div data-backdrop className="flex items-center justify-between gap-2 p-3 sm:px-6">
              <p role="status" className="text-sm font-medium tabular-nums">
                {(index ?? 0) + 1} {labels.of} {shots.length}
              </p>
              <div className="flex gap-2">
                <button type="button" className={control} disabled={level === 0} onClick={() => setLevel(level - 1)} aria-label={labels.zoomOut}>
                  <ZoomOut aria-hidden="true" className="size-5" />
                </button>
                <button type="button" className={control} disabled={level === zoomLevels.length - 1} onClick={() => setLevel(level + 1)} aria-label={labels.zoomIn}>
                  <ZoomIn aria-hidden="true" className="size-5" />
                </button>
                <button type="button" className={control} disabled={level === 0} onClick={() => setLevel(0)} aria-label={labels.reset}>
                  <RotateCcw aria-hidden="true" className="size-5" />
                </button>
                <button type="button" autoFocus className={control} onClick={close} aria-label={labels.close}>
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
            </div>

            <div
              tabIndex={zoom > 1 ? 0 : undefined}
              role="group"
              aria-label={labels.image}
              onPointerDown={swipeStart}
              onPointerUp={swipeEnd}
              className={`min-h-0 flex-1 overflow-auto overscroll-contain ${zoom === 1 ? "touch-pan-y touch-pinch-zoom" : ""}`}
            >
              <div className="relative" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                <Image key={shot.src} src={shot.src} alt={shot.alt} fill unoptimized className="lightbox-image object-contain" />
              </div>
            </div>

            <div data-backdrop className="flex items-center justify-between gap-3 p-3 sm:px-6">
              <button type="button" className={control} onClick={() => go(-1)} aria-label={labels.previous}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <p aria-live="polite" className="text-center text-sm leading-6 text-muted-foreground">
                {shot.caption}
              </p>
              <button type="button" className={control} onClick={() => go(1)} aria-label={labels.next}>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
