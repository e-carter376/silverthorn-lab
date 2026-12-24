import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from "react";

export function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => matchMedia(query).matches,
  );
}

export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

export function useOnScreen(ref: RefObject<Element | null>, rootMargin = "0px") {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin]);
  return visible;
}

/** The open card lives in the address, so every card has a link that can be shared. */
export function useCardParam() {
  const read = () => new URLSearchParams(location.search).get("card");
  const [slug, setSlug] = useState(read);

  useEffect(() => {
    const sync = () => setSlug(read());
    addEventListener("popstate", sync);
    return () => removeEventListener("popstate", sync);
  }, []);

  const open = useCallback((next: string) => {
    history.pushState({ opened: true }, "", `?card=${encodeURIComponent(next)}`);
    setSlug(next);
  }, []);

  const close = useCallback(() => {
    if (history.state?.opened) history.back();
    else history.replaceState(null, "", location.pathname);
    setSlug(null);
  }, []);

  return { slug, open, close };
}

let supported: boolean | undefined;
export function canUseWebGL() {
  supported ??= !!document.createElement("canvas").getContext("webgl2");
  return supported;
}
