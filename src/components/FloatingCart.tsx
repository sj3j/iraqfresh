import { useEffect, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { IRAQ_FRESH_MENU } from '../data/menu';

export interface FlyingOrb {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface FloatingCartProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  totalItems: number;
  totalPrice: number;
  bounceSignal: number;
  flyingOrbs: FlyingOrb[];
  onOrbComplete: (id: number) => void;
  onOpenCart: () => void;
}

export function FloatingCart({
  anchorRef,
  totalItems,
  totalPrice,
  bounceSignal,
  flyingOrbs,
  onOrbComplete,
  onOpenCart,
}: FloatingCartProps) {
  const [isBouncing, setIsBouncing] = useState(false);

  useEffect(() => {
    if (bounceSignal === 0) return;
    setIsBouncing(true);
    const timer = window.setTimeout(() => setIsBouncing(false), 320);
    return () => window.clearTimeout(timer);
  }, [bounceSignal]);

  const barPosition = 'fixed inset-x-0 bottom-0 mx-auto w-full max-w-xl px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]';
  return (
    <>
      {/* Keep the destination aligned with the badge even before the first add. */}
      <div className={`${barPosition} pointer-events-none`} aria-hidden="true">
        <div className="flex h-[54px] items-center px-5">
          <div ref={anchorRef} data-testid="cart-anchor" className="size-7" />
        </div>
      </div>

      {/* Fixed overlay layer for curved parabolic fly-to-cart particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <AnimatePresence>
          {flyingOrbs.map((orb) => {
            const midX = (orb.startX + orb.endX) / 2;
            const peakY = Math.min(orb.startY, orb.endY) - 95;

            return (
              <motion.div
                key={orb.id}
                initial={{
                  x: orb.startX - 10,
                  y: orb.startY - 10,
                  scale: 0.85,
                  opacity: 1,
                }}
                animate={{
                  x: [orb.startX - 10, midX - 10, orb.endX - 10],
                  y: [orb.startY - 10, peakY - 10, orb.endY - 10],
                  scale: [0.95, 1.25, 0.5],
                  opacity: [1, 1, 0.25],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.48,
                  times: [0, 0.45, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                onAnimationComplete={() => onOrbComplete(orb.id)}
                className="fixed top-0 left-0 flex h-5 w-5 items-center justify-center rounded-full bg-berry text-[10px] font-black text-white shadow-md"
              >
                +1
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {totalItems > 0 && (
          <motion.div
            key="cart-bar"
            className={`${barPosition} z-40 rounded-t-[22px] border-t border-line bg-white shadow-[0_-5px_20px_rgba(19,47,70,0.05)]`}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <button
              type="button"
              data-testid="floating-cart-button"
              aria-haspopup="dialog"
              onClick={onOpenCart}
              className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[15px] bg-berry px-5 py-2 font-extrabold text-white transition-colors hover:bg-[#ab251f]"
            >
              <span className="flex items-center gap-3">
                <motion.span
                  data-testid="cart-badge-count"
                  animate={{ scale: isBouncing ? [1, 1.2, 1] : 1 }}
                  transition={{ duration: 0.3 }}
                  className="grid min-h-7 min-w-7 place-items-center rounded-lg bg-white px-1.5 text-sm text-berry tabular-nums"
                >
                  {totalItems}
                </motion.span>
                عرض السلة
              </span>
              <span className="flex items-center gap-2">
                <span className="text-lg tabular-nums">
                  {totalPrice} <span className="text-sm">{IRAQ_FRESH_MENU.currency.ar_label}</span>
                </span>
                <ChevronLeft size={18} aria-hidden="true" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
