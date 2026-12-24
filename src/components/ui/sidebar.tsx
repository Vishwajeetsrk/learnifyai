import React, { createContext, useContext, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarLinkItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | null;
  badgeTone?: "default" | "success";
  isActive?: boolean;
}

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
  pinned: boolean;
  setPinned: React.Dispatch<React.SetStateAction<boolean>>;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(undefined);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
  pinned: pinnedProp,
  setPinned: setPinnedProp,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
  pinned?: boolean;
  setPinned?: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  const [openState, setOpenState] = useState(false);
  const [pinnedState, setPinnedState] = useState(false);

  const open = openProp !== undefined ? openProp : openState;
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState;
  const pinned = pinnedProp !== undefined ? pinnedProp : pinnedState;
  const setPinned = setPinnedProp !== undefined ? setPinnedProp : setPinnedState;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem("learnify_sidebar_pinned");
      if (saved === "1") {
        setPinnedState(true);
        if (openProp === undefined) setOpenState(true);
      }
    } catch {
      // ignore storage failures
    }
  }, [openProp]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setPinned((prev) => {
          const next = !prev;
          setOpen(next);
          try {
            window.localStorage.setItem("learnify_sidebar_pinned", next ? "1" : "0");
          } catch {
            // ignore
          }
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen, setPinned]);

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate, pinned, setPinned }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({
  children,
  open,
  setOpen,
  animate = true,
  pinned,
  setPinned,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
  pinned?: boolean;
  setPinned?: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  return (
    <SidebarProvider
      open={open}
      setOpen={setOpen}
      animate={animate}
      pinned={pinned}
      setPinned={setPinned}
    >
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = ({
  className,
  children,
  mobileHeaderExtra,
  hideMobileBar = false,
  ...props
}: React.ComponentProps<typeof motion.div> & {
  mobileHeaderExtra?: React.ReactNode;
  hideMobileBar?: boolean;
}) => {
  return (
    <>
      <DesktopSidebar className={className} {...props}>
        {children}
      </DesktopSidebar>
      <MobileSidebar
        className={className}
        mobileHeaderExtra={mobileHeaderExtra}
        hideMobileBar={hideMobileBar}
      >
        {children as React.ReactNode}
      </MobileSidebar>
    </>
  );
};

export const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen, animate, pinned } = useSidebar();
  const isExpanded = pinned || open;

  return (
    <motion.aside
      className={cn(
        "hidden md:flex md:flex-col h-[100dvh] sticky top-0 z-30 shrink-0 border-r border-border bg-card/85 backdrop-blur-xl px-3 py-4 overflow-x-hidden no-scrollbar select-none",
        className,
      )}
      initial={false}
      animate={{
        width: animate ? (isExpanded ? "260px" : "68px") : "260px",
      }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => {
        if (!pinned) setOpen(true);
      }}
      onMouseLeave={() => {
        if (!pinned) setOpen(false);
      }}
      {...(props as any)}
    >
      {children}
    </motion.aside>
  );
};

export const MobileSidebar = ({
  className,
  children,
  mobileHeaderExtra,
  hideMobileBar = false,
  ...props
}: React.ComponentProps<"div"> & {
  mobileHeaderExtra?: React.ReactNode;
  hideMobileBar?: boolean;
}) => {
  const ctx = useSidebar();
  const { open, setOpen } = ctx;

  return (
    <SidebarContext.Provider value={{ ...ctx, animate: false }}>
      <>
      {!hideMobileBar && (
        <div
          className={cn(
            "h-14 px-3 flex flex-row md:hidden items-center justify-between bg-card/90 backdrop-blur-lg border-b border-border w-full fixed top-0 left-0 right-0 z-40",
          )}
          {...props}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex items-center justify-center h-10 w-10 rounded-lg text-foreground hover:bg-accent transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {mobileHeaderExtra}
          </div>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "-100%", opacity: 0 }}
              transition={{
                duration: 0.26,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cn(
                "relative h-full w-[min(85vw,310px)] bg-card text-foreground p-4 z-10 flex flex-col justify-between border-r border-border shadow-2xl overflow-y-auto no-scrollbar",
                className,
              )}
            >
              <button
                type="button"
                aria-label="Close navigation menu"
                className="absolute right-3 top-3 z-50 inline-flex items-center justify-center h-10 w-10 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                onClick={() => setOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
    </SidebarContext.Provider>
  );
};

export const SidebarLink = ({
  link,
  className,
  onClick,
  trailing,
}: {
  link: SidebarLinkItem;
  className?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
}) => {
  const { open, animate, pinned } = useSidebar();
  const isExpanded = !animate || pinned || open;

  return (
    <Link
      to={link.href as any}
      onClick={onClick}
      title={!isExpanded ? link.label : undefined}
      aria-label={link.label}
      className={cn(
        "flex items-center justify-start gap-3 group/sidebar px-2.5 py-2 rounded-lg text-sm transition-colors min-h-[40px] relative",
        link.isActive
          ? "bg-primary/12 text-primary font-semibold shadow-2xs"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
        className,
      )}
    >
      <span className="flex items-center justify-center w-6 h-6 shrink-0 relative">
        {link.icon}
        {!isExpanded && link.badge && (
          <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />
        )}
      </span>

      <motion.span
        initial={false}
        animate={{
          display: isExpanded ? "inline-block" : "none",
          opacity: isExpanded ? 1 : 0,
        }}
        transition={{ duration: 0.16 }}
        className="text-sm whitespace-nowrap truncate flex-1 group-hover/sidebar:translate-x-0.5 transition-transform duration-150"
      >
        {link.label}
      </motion.span>

      {isExpanded && link.badge && (
        <span
          className={cn(
            "text-[10px] rounded-full px-1.5 py-0.5 min-w-[20px] text-center font-semibold font-mono shrink-0",
            link.badgeTone === "success"
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
              : "bg-primary text-primary-foreground",
          )}
        >
          {link.badge}
        </span>
      )}

      {isExpanded && !link.badge && trailing}
    </Link>
  );
};
