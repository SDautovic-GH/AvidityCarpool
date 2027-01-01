import { useEffect, useState } from 'react';

/**
 * Tracks all card elements (`[data-scroll-card-id="..."]`) currently occupying
 * the middle two quarters (25%–75%) of the viewport using IntersectionObserver.
 * Cards stay highlighted throughout the middle half of the screen on both
 * desktop and mobile instead of switching off prematurely when the next card enters.
 */
export function useActiveScrollCards(itemIds = [], defaultId = null, enabled = true) {
  const [activeIds, setActiveIds] = useState(
    () => new Set(defaultId ? [defaultId] : [])
  );

  // Key changes whenever the rendered card list order/membership changes
  const listKey = itemIds.join('|');

  useEffect(() => {
    if (!enabled || itemIds.length === 0) {
      setActiveIds(new Set(defaultId ? [defaultId] : []));
      return undefined;
    }

    const elements = itemIds
      .map((id) => document.querySelector(`[data-scroll-card-id="${CSS.escape(id)}"]`))
      .filter(Boolean);

    if (elements.length === 0) {
      setActiveIds(new Set(defaultId ? [defaultId] : []));
      return undefined;
    }

    const visibleSet = new Set();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-scroll-card-id');
          if (!id) continue;
          if (entry.isIntersecting) {
            visibleSet.add(id);
          } else {
            visibleSet.delete(id);
          }
        }
        if (visibleSet.size > 0) {
          setActiveIds(new Set(visibleSet));
        } else {
          setActiveIds(new Set(defaultId ? [defaultId] : []));
        }
      },
      {
        // Active zone spans the middle two quarters (25% to 75%) of the viewport
        rootMargin: '-25% 0px -25% 0px',
        threshold: 0,
      }
    );

    for (const el of elements) observer.observe(el);

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, defaultId, enabled]);

  return activeIds;
}

/**
 * Backwards-compatible single-ID helper returning the first active card ID.
 */
export function useActiveScrollCard(itemIds = [], defaultId = null, enabled = true) {
  const activeIds = useActiveScrollCards(itemIds, defaultId, enabled);
  for (const id of itemIds) {
    if (activeIds.has(id)) return id;
  }
  return defaultId;
}
