"use client";

// Tour guiado sem dependências: escurece a tela, destaca o elemento do passo e mostra um balão
// com Voltar/Próximo. Os alvos são localizados por seletor CSS (ex.: [data-tour="btn-save"]).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, GraduationCap, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TourStep {
  id: string;
  title: string;
  body: ReactNode;
  /** Seletor CSS do elemento destacado. Sem alvo (ou alvo oculto), o balão fica no centro. */
  target?: string;
  /** Aba do dashboard que precisa estar aberta neste passo. */
  tab?: string;
}

interface Props {
  steps: TourStep[];
  open: boolean;
  /** `completed` é true quando o usuário chegou ao fim (e não só fechou). */
  onClose: (completed: boolean) => void;
  /** Chamado a cada passo, para o dashboard trocar de aba. */
  onStep?: (step: TourStep) => void;
}

const PAD = 8;
const GAP = 14;
const CARD_W = 380;

const sameRect = (a: DOMRect | null, b: DOMRect) =>
  !!a && Math.abs(a.top - b.top) < 1 && Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;

export default function Tutorial({ steps, open, onClose, onStep }: Props) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [mounted, setMounted] = useState(false);
  const [cardH, setCardH] = useState(240);
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  const go = (to: number) => setIndex(Math.min(Math.max(to, 0), steps.length - 1));
  const next = () => (last ? onClose(true) : go(index + 1));

  // A cada passo: troca de aba (se preciso) e procura o alvo. O conteúdo da aba pode demorar a
  // aparecer (animação), então tenta por até ~2s.
  useEffect(() => {
    if (!open || !step) return;
    onStep?.(step);
    setRect(null);
    if (!step.target) return;
    let cancelled = false;
    let tries = 0;
    const find = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(step.target!);
      const r = el?.getBoundingClientRect();
      if (el && r && r.width > 0 && r.height > 0) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        setRect(r);
        return;
      }
      if (++tries < 20) window.setTimeout(find, 100);
    };
    find();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  // Mantém o destaque colado no elemento (scroll, resize e animações de layout).
  useEffect(() => {
    if (!open || !step?.target) return;
    const update = () => {
      const el = document.querySelector<HTMLElement>(step.target!);
      const r = el?.getBoundingClientRect();
      if (el && r && r.width > 0 && r.height > 0) setRect((prev) => (sameRect(prev, r) ? prev : r));
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const timer = window.setInterval(update, 300);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(false);
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight;
    if (h && Math.abs(h - cardH) > 1) setCardH(h);
  });
  useEffect(() => {
    if (open) nextRef.current?.focus();
  }, [open, index]);

  if (!mounted || !open || !step) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(CARD_W, vw - 24);
  let top = Math.max(16, (vh - cardH) / 2);
  let left = (vw - w) / 2;
  if (rect) {
    left = Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), vw - w - 12);
    const below = vh - rect.bottom - PAD - GAP;
    const above = rect.top - PAD - GAP;
    if (below >= cardH) top = rect.bottom + PAD + GAP;
    else if (above >= cardH) top = rect.top - PAD - GAP - cardH;
    else {
      // Alvo muito grande: o balão encosta no canto inferior direito.
      top = Math.max(16, vh - cardH - 16);
      left = Math.max(12, vw - w - 16);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* Bloqueia cliques no fundo enquanto o tutorial está aberto. */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl ring-2 ring-indigo-400/80 transition-all duration-300"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(3, 3, 6, 0.78)",
          }}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-black/75" />
      )}

      <div
        ref={cardRef}
        className="fixed rounded-2xl border border-zinc-700/70 bg-zinc-900 p-5 text-zinc-100 shadow-2xl shadow-black/60 transition-all duration-300"
        style={{ top, left, width: w }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-indigo-400">
            <GraduationCap className="h-4 w-4" />
            Passo {index + 1} de {steps.length}
          </div>
          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label="Fechar tutorial"
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 id="tour-title" className="mb-2 text-lg font-bold leading-tight">
          {step.title}
        </h3>
        <div className="space-y-2 text-sm leading-relaxed text-zinc-300">{step.body}</div>

        <div className="mt-4 flex items-center gap-1" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.id} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-indigo-500" : i < index ? "w-1.5 bg-indigo-500/50" : "w-1.5 bg-zinc-700")} />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {last ? (
            <span />
          ) : (
            <button type="button" onClick={() => onClose(false)} className="text-xs text-zinc-500 transition-colors hover:text-zinc-300">
              Pular tutorial
            </button>
          )}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => go(index - 1)} disabled={index === 0} className="h-9 border-zinc-700 bg-transparent">
              <ChevronLeft className="mr-1 h-4 w-4" /> Voltar
            </Button>
            <Button ref={nextRef} size="sm" onClick={next} className="h-9 bg-indigo-600 text-white hover:bg-indigo-500">
              {last ? "Concluir" : "Próximo"}
              {!last && <ChevronRight className="ml-1 h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}