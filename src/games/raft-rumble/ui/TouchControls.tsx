import { ArrowUp, Wind } from 'lucide-react';
import { useEffect, useRef, type PointerEvent } from 'react';

export interface Stick { x: number; y: number }

/** A thumb stick on the left and two big buttons on the right. */
export function TouchControls({ stick, onJump, onFart, cooldown }: { stick: { current: Stick }; onJump: () => void; onFart: () => void; /** 0 ready, 1 just used */ cooldown: number }) {
  const pad = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), id = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id.current || !pad.current) return;
    const r = pad.current.getBoundingClientRect(), reach = r.width * 0.36;
    let x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.current = { x, y };
    if (knob.current) knob.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`;
  };
  const end = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = null; stick.current = { x: 0, y: 0 }; if (knob.current) knob.current.style.transform = ''; };
  // Stops iOS selecting, zooming or scrolling while thumbs are busy.
  useEffect(() => { const el = root.current!; const stop = (e: Event) => e.preventDefault(); el.addEventListener('touchstart', stop, { passive: false }); el.addEventListener('contextmenu', stop); return () => { el.removeEventListener('touchstart', stop); el.removeEventListener('contextmenu', stop); stick.current = { x: 0, y: 0 }; }; }, [stick]);
  const buzz = () => navigator.vibrate?.(12);
  return (
    <div ref={root} className="pointer-events-none absolute inset-x-0 bottom-0 flex touch-none items-end justify-between pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] select-none">
      <div ref={pad} data-testid="stick" className="pointer-events-auto grid size-36 touch-none place-items-center rounded-full border-4 border-white/55 bg-[#35204d]/30"
        onPointerDown={(e) => { id.current = e.pointerId; move(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div ref={knob} className="size-16 rounded-full bg-white/90 shadow-lg" />
      </div>
      <div className="flex items-end gap-3">
        <button type="button" aria-label="Fart boost" className="pointer-events-auto relative mb-1 grid size-20 touch-none place-items-center overflow-hidden rounded-full border-4 border-white/70 bg-[#8fc93a] text-[#2c3d0d] active:scale-95" onPointerDown={() => { buzz(); onFart(); }}>
          <span className="absolute inset-x-0 bottom-0 bg-[#35204d]/55" style={{ height: `${cooldown * 100}%` }} /><Wind size={34} strokeWidth={2.6} className="relative" />
        </button>
        <button type="button" aria-label="Jump" className="pointer-events-auto grid size-24 touch-none place-items-center rounded-full border-4 border-white/70 bg-[#ff5f9e] text-white active:scale-95" onPointerDown={() => { buzz(); onJump(); }}><ArrowUp size={44} strokeWidth={3} /></button>
      </div>
    </div>
  );
}
