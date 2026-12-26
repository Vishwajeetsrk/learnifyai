import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./plated-tab-bar.module.css";

export interface PlatedTabItem<T extends string = string> {
  id: T;
  label: string;
  href?: string;
  openNewTab?: boolean;
  icon?: ReactNode;
  unread?: boolean;
  dropdown?: ReactNode;
}

export interface PlatedTabBarProps<T extends string = string> {
  items: PlatedTabItem<T>[];
  value: T;
  hoveredValue?: T | null;
  onChange?: (id: T) => void;
  onHover?: (id: T | null) => void;
  className?: string;
  ariaLabel?: string;
}

interface Geom {
  left: number;
  width: number;
  centerX: number;
}

export function PlatedTabBar<T extends string = string>({
  items,
  value,
  hoveredValue = null,
  onChange,
  onHover,
  className,
  ariaLabel = "Primary navigation",
}: PlatedTabBarProps<T>) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLElement | null>>({});

  const targetId = hoveredValue ?? value;
  const activeItem = items.find((i) => i.id === targetId);

  const [leadGeom, setLeadGeom] = useState<Geom | null>(null);
  const [trailGeom, setTrailGeom] = useState<Geom | null>(null);
  const [spectral, setSpectral] = useState(false);

  const measure = (id: string): Geom | null => {
    const el = btnRefs.current[id];
    const track = trackRef.current;
    const wrap = wrapRef.current;
    if (!el || !track || !wrap) return null;
    const tr = track.getBoundingClientRect();
    const br = el.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    return {
      left: br.left - tr.left,
      width: br.width,
      centerX: br.left - wr.left + br.width / 2,
    };
  };

  useLayoutEffect(() => {
    const g = measure(targetId);
    if (!g) return;
    setLeadGeom(g);
    setTrailGeom(g);
    if (hoveredValue !== null) {
      setSpectral(true);
      const t = window.setTimeout(() => setSpectral(false), 380);
      return () => window.clearTimeout(t);
    }
    setSpectral(false);
  }, [targetId, hoveredValue, items.length]);

  useEffect(() => {
    const onResize = () => {
      const g = measure(targetId);
      if (g) {
        setLeadGeom(g);
        setTrailGeom(g);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [targetId]);

  const plateLeft =
    leadGeom && trailGeom ? Math.min(leadGeom.left, trailGeom.left) : leadGeom?.left ?? 0;
  const plateRight =
    leadGeom && trailGeom
      ? Math.max(leadGeom.left + leadGeom.width, trailGeom.left + trailGeom.width)
      : (leadGeom?.left ?? 0) + (leadGeom?.width ?? 0);
  const plateWidth = Math.max(0, plateRight - plateLeft);

  const openDropdownItem = hoveredValue ? items.find((i) => i.id === hoveredValue && i.dropdown) : undefined;
  const dropdownCenterX = openDropdownItem ? measure(openDropdownItem.id)?.centerX ?? 120 : 120;

  return (
    <div
      ref={wrapRef}
      className={cn(styles.navWrap, className)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className={styles.trayShell} role="navigation" aria-label={ariaLabel}>
        <div className={styles.trayGrain} aria-hidden="true" />
        <div ref={trackRef} className={styles.track}>
          {leadGeom && plateWidth > 0 && (
            <>
              <motion.div
                className={cn(styles.plate, spectral && styles.plateSpectral)}
                aria-hidden="true"
                initial={false}
                animate={{ x: plateLeft, width: plateWidth }}
                transition={{
                  x: { type: "spring", stiffness: 580, damping: 36, mass: 0.75 },
                  width: { type: "spring", stiffness: 540, damping: 34, mass: 0.75 },
                }}
              />
              <motion.div
                aria-hidden="true"
                style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
                animate={{ x: leadGeom.left, width: leadGeom.width }}
                transition={{ type: "spring", stiffness: 620, damping: 36, mass: 0.7 }}
                onUpdate={(latest) => {
                  if (typeof latest.x === "number" && typeof latest.width === "number") {
                    setLeadGeom((prev) =>
                      prev ? { ...prev, left: latest.x as number, width: latest.width as number } : null,
                    );
                  }
                }}
              />
              <motion.div
                aria-hidden="true"
                style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
                animate={{ x: trailGeom?.left ?? leadGeom.left, width: trailGeom?.width ?? leadGeom.width }}
                transition={{ type: "spring", stiffness: 460, damping: 35, mass: 0.8 }}
                onUpdate={(latest) => {
                  if (typeof latest.x === "number" && typeof latest.width === "number") {
                    setTrailGeom((prev) =>
                      prev ? { ...prev, left: latest.x as number, width: latest.width as number } : null,
                    );
                  }
                }}
              />
            </>
          )}

          {items.map((item) => {
            const isSelected = activeItem?.id === item.id;
            const hasDropdown = Boolean(item.dropdown);
            const commonProps = {
              ref: (el: HTMLElement | null) => {
                btnRefs.current[item.id] = el;
              },
              onMouseEnter: () => onHover?.(item.id),
              onFocus: () => onHover?.(item.id),
              className: cn(styles.tabBtn, isSelected && styles.tabBtnActive),
              "aria-current": value === item.id ? ("page" as const) : undefined,
              "aria-haspopup": hasDropdown ? ("menu" as const) : undefined,
              "aria-expanded": hasDropdown ? openDropdownItem?.id === item.id : undefined,
            };

            const inner = (
              <>
                {item.icon && (
                  <span className={styles.iconWrap}>
                    {item.icon}
                    {item.unread && <span className={styles.unreadDot} />}
                  </span>
                )}
                <span>{item.label}</span>
                {hasDropdown && (
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 opacity-80 transition-transform duration-200",
                      openDropdownItem?.id === item.id && "rotate-180 opacity-100 text-[#00A6FB]",
                    )}
                  />
                )}
              </>
            );

            if (item.href && item.openNewTab) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onChange?.(item.id)}
                  {...(commonProps as any)}
                >
                  {inner}
                </a>
              );
            }

            if (item.href) {
              return (
                <Link
                  key={item.id}
                  to={item.href as any}
                  preload="intent"
                  onClick={() => {
                    onChange?.(item.id);
                    onHover?.(null);
                  }}
                  {...(commonProps as any)}
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onHover?.(openDropdownItem?.id === item.id ? null : item.id);
                  onChange?.(item.id);
                }}
                {...(commonProps as any)}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Animated Dropdown matching Learnify PlatedTabBar pill physics */}
      <AnimatePresence>
        {openDropdownItem?.dropdown && (
          <motion.div
            key={openDropdownItem.id}
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            style={{
              left: Math.max(0, Math.round(dropdownCenterX)),
              transform: "translateX(-50%)",
            }}
            className={cn(styles.dropdownPortal, "backdrop-blur-xl")}
          >
            {openDropdownItem.dropdown}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
