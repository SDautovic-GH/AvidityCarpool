import { useEffect, useState } from 'react';

/**
 * Tracks which card element (`[data-scroll-card-id="..."]`) currently sits
 * in the upper reading zone of the viewport using IntersectionObserver.
 * Falls back to `defaultId` when nothing is intersecting or list is empty.
 */
export function useActiveScrollCard(itemIds = [], defaultId = null, enabled = true) {
  const [activeId, setActiveId] = useState(defaultId);

  // Key changes whenever the rendered card list order/membership changes
  const listKey = itemIds.join('|');

  useEffect(() => {
    if (!enabled || itemIds.length === 0) {
      setActiveId(defaultId);
      return undefined;
    }

    const elements = itemIds
      .map((id) => document.querySelector(`[data-scroll-card-id="${CSS.escape(id)}"]`))
      .filter(Boolean);

    if (elements.length === 0) {
      setActiveId(defaultId);
      return undefined;
    }

    setActiveId((prev) => (prev && itemIds.includes(prev) ? prev : defaultId || itemIds[0]));

    const visibleMap = new Map();

    const pickActive = () => {
      if (visibleMap.size === 0) return;
      const targetY = window.innerHeight * 0.25;
      let bestId = null;
      let bestDist = Infinity;
      for (const [id, el] of visibleMap.entries()) {
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = id;
        }
      }
      if (bestId) setActiveId(bestId);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-scroll-card-id');
          if (!id) continue;
          if (entry.isIntersecting) {
            visibleMap.set(id, entry.target);
          } else {
            visibleMap.delete(id);
          }
        }
        pickActive();
      },
      {
        rootMargin: '-18% 0px -55% 0px',
        threshold: 0,
      }
    );

    for (const el of elements) observer.observe(el);

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, defaultId, enabled]);

  return activeId;
}
