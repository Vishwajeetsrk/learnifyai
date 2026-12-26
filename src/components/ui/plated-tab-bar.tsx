import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Link } from "@tanstack/react-router";
import s from "./plated-tab-bar.module.css";

export interface PlatedTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  href?: string;
  openNewTab?: boolean;
  showDot?: boolean;
}

const LEAD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const TRAIL_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

export function PlatedTabBar<T extends string>({
  items,
  value,
  hoveredValue,
  onHover,
  onSelect,
  ariaLabel = "Primary Navigation",
}: {
  items: PlatedTabItem<T>[];
  value: T;
  hoveredValue?: T | null;
  onHover?: (id: T | null) => void;
  onSelect?: (id: T) => void;
  ariaLabel?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const leftVal = useMotionValue(0);
  const rightVal = useMotionValue(0);
  const plateWidth = useTransform([leftVal, rightVal], ([l, r]: number[]) => Math.max(24, r - l));
  const scaleY = useMotionValue(1);
  const opacityVal = useMotionValue(0);
  const prevBounds = useRef<[number, number] | null>(null);
  const [spectral, setSpectral] = useState(false);
  const reduce = useReducedMotion();

  const targetId = hoveredValue ?? value;

  const movePlate = useCallback(
    (animated: boolean) => {
      const box = trackRef.current;
      if (!box) return;
      const el = box.querySelector<HTMLElement>(`[data-plated-tab="${targetId}"]`);
      if (!el || !el.offsetWidth) {
        opacityVal.set(0);
        prevBounds.current = null;
        return;
      }

      const targetLeft = el.offsetLeft;
      const targetRight = el.offsetLeft + el.offsetWidth;
      const prev = prevBounds.current;
      prevBounds.current = [targetLeft, targetRight];

      const scroller = box.parentElement;
      if (scroller && scroller.scrollWidth > scroller.clientWidth) {
        const scrollToX = Math.max(0, targetLeft - scroller.clientWidth / 2 + el.offsetWidth / 2);
        if (typeof scroller.scrollTo === "function") {
          scroller.scrollTo({ left: scrollToX, behavior: animated && !reduce ? "smooth" : "auto" });
        }
      }

      if (!animated || reduce || !prev || prev[0] === targetLeft) {
        leftVal.set(targetLeft);
        rightVal.set(targetRight);
        opacityVal.set(1);
        scaleY.set(1);
        return;
      }

      opacityVal.set(1);
      setSpectral(true);
      const movingRight = targetLeft > prev[0];
      animate(leftVal, targetLeft, {
        duration: movingRight ? 0.42 : 0.26,
        ease: movingRight ? TRAIL_EASE : LEAD_EASE,
      });
      animate(rightVal, targetRight, {
        duration: movingRight ? 0.26 : 0.42,
        ease: movingRight ? LEAD_EASE : TRAIL_EASE,
      });
      animate(scaleY, [1, 0.87, 1], { duration: 0.32, ease: LEAD_EASE });

      const timer = window.setTimeout(() => setSpectral(false), 280);
      return () => window.clearTimeout(timer);
    },
    [targetId, reduce, leftVal, rightVal, scaleY, opacityVal],
  );

  useLayoutEffect(() => {
    return movePlate(true);
  }, [movePlate]);

  useEffect(() => {
    const box = trackRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => movePlate(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [movePlate]);

  return (
    <nav aria-label={ariaLabel} className={s.navWrap} onMouseLeave={() => onHover?.(null)}>
      <div className={s.trayShell}>
        <div className={s.trayGrain} aria-hidden="true" />
        <div ref={trackRef} className={s.track} role="tablist">
          <motion.div
            aria-hidden="true"
            className={`${s.plate} ${spectral ? s.plateSpectral : ""}`}
            style={{
              x: leftVal,
              width: plateWidth,
              scaleY,
              opacity: opacityVal,
            }}
          />
          {items.map((it) => {
            const active = value === it.id || hoveredValue === it.id;
            const content = (
              <>
                {it.icon && (
                  <span className={s.iconWrap}>
                    {it.icon}
                    {it.showDot ? <span className={s.unreadDot} aria-label="Unread alert" /> : null}
                  </span>
                )}
                <span>{it.label}</span>
              </>
            );

            if (it.href) {
              if (it.openNewTab) {
                return (
                  <a
                    key={it.id}
                    href={it.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-plated-tab={it.id}
                    onMouseEnter={() => onHover?.(it.id)}
                    className={`${s.tabBtn} ${active ? s.tabBtnActive : ""}`}
                  >
                    {content}
                  </a>
                );
              }
              return (
                <Link
                  key={it.id}
                  to={it.href as any}
                  preload="intent"
                  data-plated-tab={it.id}
                  aria-current={value === it.id ? "page" : undefined}
                  onMouseEnter={() => onHover?.(it.id)}
                  onClick={() => onSelect?.(it.id)}
                  className={`${s.tabBtn} ${active ? s.tabBtnActive : ""}`}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={it.id}
                type="button"
                role="tab"
                data-plated-tab={it.id}
                aria-selected={value === it.id}
                onMouseEnter={() => onHover?.(it.id)}
                onClick={() => onSelect?.(it.id)}
                className={`${s.tabBtn} ${active ? s.tabBtnActive : ""}`}
              >
                {content}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
