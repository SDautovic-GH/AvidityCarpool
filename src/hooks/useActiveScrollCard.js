import { useEffect, useState } from 'react';

/**
 * Tracks the single card element (`[data-scroll-card-id="..."]`) that occupies
 * the most area inside the middle two quarters (25%–75%) of the viewport.
 * Strictly returns at most ONE active card ID at a time, holding it smoothly
 * through the middle of the screen on both desktop and mobile.
 */
export function useActiveScrollCards(itemIds = [], defaultId = null, enabled = true) {
  const [activeId, setActiveId] = useState(defaultId);

  const listKey = itemIds.join('|');

  useEffect(() => {
    if (!enabled || itemIds.length === 0) {
      setActiveId(defaultId);
      return undefined;
    }

    const getElements = () =>
      itemIds
        .map((id) => ({
          id,
          el: document.querySelector(`[data-scroll-card-id="${CSS.escape(id)}"]`),
        }))
        .filter((item) => Boolean(item.el));

    let rafId = 0;

    const pickActive = () => {
      rafId = 0;
      const items = getElements();
      if (items.length === 0) {
        setActiveId(defaultId);
        return;
      }

      const vh = window.innerHeight;
      const bandTop = vh * 0.25;
      const bandBottom = vh * 0.75;
      const centerY = vh * 0.5;

      let bestId = null;
      let bestOverlap = 0;
      let bestCenterDist = Infinity;

      for (const { id, el } of items) {
        const rect = el.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(rect.bottom, bandBottom) - Math.max(rect.top, bandTop)
        );
        const cardCenter = rect.top + rect.height / 2;
        const centerDist = Math.abs(cardCenter - centerY);

        if (
          overlap > bestOverlap ||
          (overlap === bestOverlap && overlap > 0 && centerDist < bestCenterDist)
        ) {
          bestOverlap = overlap;
          bestCenterDist = centerDist;
          bestId = id;
        }
      }

      if (bestId) {
        setActiveId(bestId);
      } else if (defaultId && itemIds.includes(defaultId)) {
        setActiveId(defaultId);
      } else {
        setActiveId(items[0].id);
      }
    };

    const schedulePick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(pickActive);
      }
    };

    pickActive();
    window.addEventListener('scroll', schedulePick, { passive: true });
    window.addEventListener('resize', schedulePick, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedulePick);
      window.removeEventListener('resize', schedulePick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, defaultId, enabled]);

  return new Set(activeId ? [activeId] : []);
}

/**
 * Single-ID helper returning the active card ID.
 */
export function useActiveScrollCard(itemIds = [], defaultId = null, enabled = true) {
  const activeIds = useActiveScrollCards(itemIds, defaultId, enabled);
  for (const id of activeIds) return id;
  return defaultId;
}
