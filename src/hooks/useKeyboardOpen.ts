import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
  }
  return el.isContentEditable;
}

/**
 * Tracks whether the soft keyboard is currently open on Android APK or mobile browser.
 * Used to hide the floating bottom tab dock cleanly so it never rides on top of the keyboard.
 */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const setAttr = (val: boolean) => {
      setOpen(val);
      if (val) document.documentElement.dataset.keyboardOpen = 'true';
      else delete document.documentElement.dataset.keyboardOpen;
    };

    if (Capacitor.isNativePlatform()) {
      const s1 = Keyboard.addListener('keyboardWillShow', () => setAttr(true));
      const s2 = Keyboard.addListener('keyboardDidShow', () => setAttr(true));
      const s3 = Keyboard.addListener('keyboardWillHide', () => setAttr(false));
      const s4 = Keyboard.addListener('keyboardDidHide', () => setAttr(false));

      const onFocusIn = (e: FocusEvent) => {
        if (isEditableElement(e.target)) setAttr(true);
      };
      const onFocusOut = () => {
        window.setTimeout(() => {
          if (!isEditableElement(document.activeElement)) setAttr(false);
        }, 120);
      };

      document.addEventListener('focusin', onFocusIn);
      document.addEventListener('focusout', onFocusOut);

      return () => {
        void s1.then((h) => h.remove());
        void s2.then((h) => h.remove());
        void s3.then((h) => h.remove());
        void s4.then((h) => h.remove());
        document.removeEventListener('focusin', onFocusIn);
        document.removeEventListener('focusout', onFocusOut);
        delete document.documentElement.dataset.keyboardOpen;
      };
    }

    // Mobile web browser fallback via visualViewport + focus state
    const baseHeight = window.innerHeight;
    const checkViewport = () => {
      const vv = window.visualViewport;
      if (vv && vv.height < baseHeight * 0.78) {
        setAttr(true);
      } else if (!isEditableElement(document.activeElement)) {
        setAttr(false);
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth < 1024 && isEditableElement(e.target)) {
        setAttr(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isEditableElement(document.activeElement)) setAttr(false);
      }, 120);
    };

    window.visualViewport?.addEventListener('resize', checkViewport);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      window.visualViewport?.removeEventListener('resize', checkViewport);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      delete document.documentElement.dataset.keyboardOpen;
    };
  }, []);

  return open;
}

