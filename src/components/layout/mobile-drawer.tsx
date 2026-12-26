import { useCallback, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/brand-logo';
import { NavList } from '@/components/layout/nav-list';
import { Button } from '@/components/ui/button';

interface MobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  drawerId: string;
}

export function MobileDrawer({ open, onOpenChange, drawerId }: MobileDrawerProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const isClosingRef = useRef(false);

  const closeDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller || !dialog.open || isClosingRef.current) return;

    isClosingRef.current = true;
    if (typeof scroller.scrollTo !== 'function') {
      dialog.close();
      isClosingRef.current = false;
      onOpenChange(false);
      return;
    }

    scroller.scrollTo({ left: scroller.offsetWidth || 320, behavior: 'auto' });
    window.setTimeout(() => {
      if (dialog.open && isClosingRef.current) {
        dialog.close();
        isClosingRef.current = false;
        onOpenChange(false);
      }
    }, 350);
  }, [onOpenChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    if (open && !dialog.open) {
      isClosingRef.current = false;
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }

      const supportsInitialTarget =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('scroll-initial-target', 'nearest');

      if (!supportsInitialTarget && typeof scroller.scrollTo === 'function') {
        scroller.scrollTo({ left: scroller.offsetWidth || 320, behavior: 'instant' });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            scroller.scrollTo({ left: 0, behavior: 'auto' });
          });
        });
      } else if (typeof scroller.scrollTo === 'function') {
        scroller.scrollTo({ left: 0, behavior: 'auto' });
      }
    } else if (!open && dialog.open) {
      closeDrawer();
    }
  }, [open, closeDrawer]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()');

    if (supportsScrollTimeline) return;

    const handleScroll = () => {
      const width = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
      dialog.style.setProperty('--drawer-backdrop', String(ratio));
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !sheet || typeof IntersectionObserver === 'undefined') return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 1);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && dialog.open) {
          dialog.close();
          isClosingRef.current = false;
          onOpenChange(false);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] },
    );

    observer.observe(sheet);
    return () => observer.disconnect();
  }, [onOpenChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !sheet) return;

    const handleClick = (event: MouseEvent) => {
      if (!sheet.contains(event.target as Node)) closeDrawer();
    };
    const handleCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      } else {
        onOpenChange(false);
      }
    };

    dialog.addEventListener('click', handleClick);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('click', handleClick);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [closeDrawer, onOpenChange]);

  return (
    <dialog
      ref={dialogRef}
      id={drawerId}
      className="mobile-drawer lg:hidden"
      aria-label={t('app.menu')}
    >
      <div ref={scrollerRef} className="mobile-drawer-scroller">
        <div ref={sheetRef} className="mobile-drawer-sheet">
          <div className="flex h-[var(--topbar-height)] items-center justify-between border-b border-border px-4">
            <Link to="/" onClick={closeDrawer}>
              <BrandLogo />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('app.closeMenu')}
              autoFocus
              onClick={closeDrawer}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>

          <nav aria-label="Mobile navigation" className="overflow-y-auto px-2.5 py-4">
            <NavList onNavigate={closeDrawer} />
          </nav>
        </div>
      </div>
    </dialog>
  );
}
