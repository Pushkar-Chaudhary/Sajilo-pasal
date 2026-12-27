import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { money, originOf } from '../lib/format.js';
import { prefersReducedMotion } from '../lib/motion.js';
import { Icon } from './Icon.jsx';
import { AddButton } from './ProductCard.jsx';
import { ProductImage } from './ui.jsx';

const SLOTS = 8;
const STEP = 360 / SLOTS;
const mod = (value, size) => ((value % size) + size) % size;

// A CSS 3D turntable of real listings: drag, swipe, use the buttons, or let it turn.
export function HeroStage({ products }) {
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const ring = useRef(null);
  const stage = useRef(null);
  const drag = useRef(null);
  const held = useRef(false);

  // The ring always has eight faces, so a small catalog repeats itself.
  const faces = useMemo(() => Array.from({ length: SLOTS }, (_, index) => products[index % products.length]), [products]);
  const front = mod(turn, SLOTS);
  const product = faces[front];

  useEffect(() => {
    if (!playing) return undefined;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(stage.current);
    const timer = window.setInterval(() => {
      if (visible && !held.current && !document.hidden) setTurn((current) => current + 1);
    }, 3800);
    return () => { observer.disconnect(); window.clearInterval(timer); };
  }, [playing]);

  const startDrag = (event) => {
    if (event.button) return;
    drag.current = { x: event.clientX, moved: 0 };
  };
  const moveDrag = (event) => {
    if (!drag.current) return;
    drag.current.moved = event.clientX - drag.current.x;
    if (Math.abs(drag.current.moved) > 6) {
      if (!ring.current.classList.contains('is-dragging')) {
        ring.current.classList.add('is-dragging');
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      ring.current.style.setProperty('--drag', `${drag.current.moved * 0.28}deg`);
    }
  };
  const endDrag = () => {
    if (!drag.current) return;
    const { moved } = drag.current;
    drag.current = null;
    ring.current.classList.remove('is-dragging');
    ring.current.style.setProperty('--drag', '0deg');
    if (Math.abs(moved) > 24) setTurn((current) => current - (Math.round((moved * 0.28) / STEP) || Math.sign(moved)));
  };

  const face = (index) => {
    let offset = index - front;
    if (offset > SLOTS / 2) offset -= SLOTS;
    if (offset < -SLOTS / 2) offset += SLOTS;
    setTurn((current) => current + offset);
  };

  return <section
    className="stage"
    ref={stage}
    aria-roledescription="carousel"
    aria-label="Featured products"
    onPointerEnter={() => { held.current = true; }}
    onPointerLeave={() => { held.current = false; }}
    onFocus={() => { held.current = true; }}
    onBlur={() => { held.current = false; }}
  >
    <div className="stage-view" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
      <div className="stage-ring" ref={ring} style={{ '--turn': `${-turn * STEP}deg` }} aria-hidden="true">
        <span className="stage-disc" />
        {faces.map((item, index) => <div
          key={index}
          className={`stage-face${index === front ? ' is-front' : ''}`}
          style={{ '--at': `${index * STEP}deg` }}
          onClick={() => face(index)}
        >
          <ProductImage src={item.images?.[0]} category={item.category} eager sizes="260px" />
        </div>)}
      </div>
    </div>
    <div className="stage-card" data-product={product._id}>
      <span className="stage-thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="64px" eager /></span>
      <div className="stage-copy">
        <Link to={`/products/${product._id}`} state={{ preview: product }} viewTransition>{product.name}</Link>
        <span>{money(product.price)}{originOf(product.location) && ` · ${originOf(product.location)}`}</span>
      </div>
      <AddButton key={product._id} product={product} className="btn btn-gold" />
    </div>
    <div className="stage-controls">
      <button type="button" onClick={() => setTurn((current) => current - 1)} aria-label="Previous product"><Icon name="left" size={20} /></button>
      <button type="button" onClick={() => setPlaying((current) => !current)} aria-label={playing ? 'Pause rotation' : 'Start rotation'}><Icon name={playing ? 'pause' : 'play'} size={18} /></button>
      <button type="button" onClick={() => setTurn((current) => current + 1)} aria-label="Next product"><Icon name="right" size={20} /></button>
    </div>
  </section>;
}
