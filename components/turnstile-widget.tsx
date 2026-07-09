// Client-graph only: imported by "use client" forms, so no directive needed.

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__turnstileReady";

interface TurnstileApi {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      theme: "light" | "dark" | "auto";
    },
  ) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __turnstileReady?: () => void;
  }
}

function whenTurnstileReady(callback: (api: TurnstileApi) => void) {
  if (window.turnstile) {
    callback(window.turnstile);
    return;
  }

  const previous = window.__turnstileReady;
  window.__turnstileReady = () => {
    previous?.();
    if (window.turnstile) callback(window.turnstile);
  };

  if (!document.querySelector(`script[src="${TURNSTILE_SRC}"]`)) {
    const script = document.createElement("script");
    script.src = TURNSTILE_SRC;
    script.async = true;
    document.head.appendChild(script);
  }
}

export interface TurnstileHandle {
  reset: () => void;
}

export function TurnstileWidget({
  siteKey,
  onToken,
  handle,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  handle?: Ref<TurnstileHandle>;
}) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  });

  useImperativeHandle(handle, () => ({
    reset: () => {
      if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
    },
  }));

  useEffect(() => {
    let disposed = false;

    whenTurnstileReady((api) => {
      if (disposed || !widgetRef.current || widgetIdRef.current) return;
      widgetIdRef.current = api.render(widgetRef.current, {
        sitekey: siteKey,
        callback: (t) => onTokenRef.current(t),
        "expired-callback": () => onTokenRef.current(""),
        "error-callback": () => onTokenRef.current(""),
        theme: "light",
      });
    });

    return () => {
      disposed = true;
      if (widgetIdRef.current) {
        window.turnstile?.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  return <div ref={widgetRef} className="min-h-[65px]" />;
}
