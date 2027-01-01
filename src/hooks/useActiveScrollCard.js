import { useEffect, useState } from 'react';

/**
 * Tracks which card element (`[data-scroll-card-id="..."]`) should be active
 * as the user scrolls. A card activates as soon as its top edge crosses up
 * past two-thirds down the viewport (one-third up from the bottom) on both
 * desktop and mobile. Falls back to `defaultId` when nothing matches.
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
      const triggerY = window.innerHeight * (2 / 3);
      let crossedId = null;
      let crossedTop = -Infinity;
      let firstId = null;
      let firstTop = Infinity;

      for (const [id, el] of visibleMap.entries()) {
        const rect = el.getBoundingClientRect();
        if (rect.top < firstTop) {
          firstTop = rect.top;
          firstId = id;
        }
        // Pick the latest card whose top has crossed above the 2/3 viewport line
        if (rect.top <= triggerY && rect.top > crossedTop) {
          crossedTop = rect.top;
          crossedId = id;
        }
      }

      const nextId = crossedId || firstId;
      if (nextId) setActiveId(nextId);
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
        // Active zone spans from top down to 2/3 of viewport height (1/3 from bottom)
        rootMargin: '0px 0px -33% 0px',
        threshold: 0,
      }
    );

    for (const el of elements) observer.observe(el);

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, defaultId, enabled]);

  return activeId;
}
