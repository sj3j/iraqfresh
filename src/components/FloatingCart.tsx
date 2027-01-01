import { useEffect, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';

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
  bounceSignal: number;
  flyingOrbs: FlyingOrb[];
  onOrbComplete: (id: number) => void;
  onOpenCart: () => void;
}

export function FloatingCart({
  anchorRef,
  totalItems,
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

  return (
    <>
      {/* Permanent invisible fixed anchor at exact bottom-left cart coordinates */}
      <div
        ref={anchorRef}
        data-testid="cart-anchor"
        aria-hidden="true"
        className="pointer-events-none fixed bottom-6 left-6 z-40 h-14 w-14"
      />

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
                className="fixed top-0 left-0 flex h-5 w-5 items-center justify-center rounded-full bg-[#A3E635] text-[10px] font-black text-[#121215] shadow-[0_0_16px_rgba(163,230,53,0.75)]"
              >
                +1
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Conditional Floating Circular Cart Button (hidden when totalItems === 0) */}
      <AnimatePresence>
        {totalItems > 0 && (
          <motion.button
            key="floating-cart-btn"
            type="button"
            data-testid="floating-cart-button"
            onClick={onOpenCart}
            aria-label={`افتح سلة الطلبات، ${totalItems} عنصر`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: isBouncing ? [1, 1.2, 0.94, 1] : 1,
              opacity: 1,
            }}
            exit={{
              scale: 0.4,
              opacity: 0,
              transition: { duration: 0.16, ease: 'easeIn' },
            }}
            transition={
              isBouncing
                ? {
                    scale: { type: 'tween', duration: 0.32, ease: 'easeInOut' },
                    opacity: { duration: 0.2 },
                  }
                : {
                    type: 'spring',
                    stiffness: 420,
                    damping: 22,
                  }
            }
            className="fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#A3E635] text-[#121215] shadow-[0_10px_30px_rgba(0,0,0,0.55)] ring-1 ring-white/20 transition-colors hover:bg-[#BEF264] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] cursor-pointer"
          >
            <ShoppingBag className="h-6 w-6 stroke-[2.25]" aria-hidden="true" />
            <motion.span
              key={totalItems}
              data-testid="cart-badge-count"
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 20 }}
              className="tabular-nums absolute -top-1.5 -right-1.5 flex h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-[#121215] bg-[#10B981] px-1.5 text-xs font-extrabold text-[#0B110E]"
            >
              {totalItems}
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
