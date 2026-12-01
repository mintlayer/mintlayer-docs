import React, {Suspense, lazy, useEffect, useRef, useState} from 'react';
import type {Props} from '@theme/Mermaid';

const LazyMermaid = lazy(() => import('@theme-original/Mermaid'));

/**
 * Lazy-loads the Mermaid runtime (~611 KB) only when a diagram is near the
 * viewport and the browser is idle, keeping initial page hydration fast on
 * mobile without changing any Markdown diagram source.
 */
export default function MermaidWrapper(props: Props): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || shouldLoad) return;

    let cancelled = false;
    const scheduleLoad = () => {
      if (cancelled) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: {timeout: number}) => number;
      };
      if (typeof win.requestIdleCallback === 'function') {
        win.requestIdleCallback(() => {
          if (!cancelled) setShouldLoad(true);
        }, {timeout: 1500});
      } else {
        setTimeout(() => {
          if (!cancelled) setShouldLoad(true);
        }, 150);
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      scheduleLoad();
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          scheduleLoad();
        }
      },
      {rootMargin: '200px 0px'},
    );
    observer.observe(el);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [shouldLoad]);

  return (
    <div ref={containerRef} style={{minHeight: shouldLoad ? undefined : 120}}>
      {shouldLoad ? (
        <Suspense fallback={<div style={{minHeight: 120}} aria-busy="true" />}>
          <LazyMermaid {...props} />
        </Suspense>
      ) : null}
    </div>
  );
}
