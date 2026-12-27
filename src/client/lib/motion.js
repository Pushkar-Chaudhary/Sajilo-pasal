import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

// Writes the pointer position as --tilt-x/--tilt-y (-1 to 1); CSS decides what moves.
export function useTilt() {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const onPointerMove = useCallback((event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const element = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const box = element.getBoundingClientRect();
      element.style.setProperty('--tilt-x', (((clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      element.style.setProperty('--tilt-y', (((clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    });
  }, []);
  const onPointerLeave = useCallback((event) => {
    cancelAnimationFrame(frame.current);
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  }, []);
  return { onPointerMove, onPointerLeave };
}

// Sends a copy of the product photo along an arc into the visible bag icon.
export function flyToBag(source) {
  if (!source || prefersReducedMotion()) return;
  const photo = source.closest('[data-product]')?.querySelector('img');
  const bag = [...document.querySelectorAll('[data-bag]')].find((element) => element.offsetParent !== null);
  if (!photo || !bag || !photo.animate) return;
  const from = photo.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  if (!from.width || from.bottom < 0 || from.top > window.innerHeight) return;
  const size = Math.min(from.width, 150);
  const ghost = document.createElement('img');
  ghost.src = photo.currentSrc || photo.src;
  ghost.alt = '';
  ghost.className = 'bag-ghost';
  Object.assign(ghost.style, {
    left: `${from.left + (from.width - size) / 2}px`,
    top: `${from.top + (from.height - size) / 2}px`,
    width: `${size}px`,
    height: `${size}px`
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = ghost.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(.62) rotate(-8deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(6deg)`, opacity: 0.5 }
  ], { duration: 620, easing: 'cubic-bezier(.5, .05, .3, 1)' });
  const land = () => {
    ghost.remove();
    bag.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
  };
  flight.onfinish = land;
  flight.oncancel = () => ghost.remove();
}

// On phones the side navigation is a scrolling row: bring the current page's tab into view.
export function useActiveTab() {
  const nav = useRef(null);
  useLayoutEffect(() => {
    const row = nav.current;
    const tab = row?.querySelector('.active');
    if (tab) row.scrollLeft = tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, []);
  return nav;
}
