// Vanilla adaptation of the supplied spring-driven SquishSwitch.
document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('theme-toggle');
  const thumb = button.querySelector('.squish-switch__thumb');
  const track = button.querySelector('.squish-switch__track');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const min = 4, max = 42, mid = 23;
  const clamp = x => Math.min(max, Math.max(min, x));
  const on = () => button.getAttribute('aria-checked') === 'true';
  let x = on() ? max : min, velocity = 0, target = x;
  let grip = null, frame = 0, last = 0, hover = false, skipClick = false;
  let swell = 1, swellVelocity = 0;
  function paint() {
    const stretch = reduce.matches ? 1 : 1 + Math.min(.4, Math.abs(velocity) / 600) * .36;
    thumb.style.transform = 'translateX(' + x + 'px) scale(' + stretch * swell + ',' + swell / stretch + ')';
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const goal = grip ? 1.09 : hover ? 1.035 : 1;
    if (reduce.matches) {
      if (!grip) x = target;
      swell = 1; velocity = 0; swellVelocity = 0;
    } else {
      for (let remaining = dt; remaining > 0;) {
        const h = Math.min(remaining, 1 / 120);
        if (!grip) {
          velocity += (320 * (target - x) - 29 * velocity) / .9 * h;
          x += velocity * h;
        }
        swellVelocity += (520 * (goal - swell) - 34 * swellVelocity) / .6 * h;
        swell += swellVelocity * h;
        remaining -= h;
      }
    }
    paint();
    if (!reduce.matches && ((!grip && Math.abs(target - x) + Math.abs(velocity) > .01) ||
        Math.abs(goal - swell) + Math.abs(swellVelocity) > .001)) frame = requestAnimationFrame(tick);
    else if (!grip) { x = target; velocity = 0; paint(); }
  }
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function commit(checked) {
    if (checked !== on()) button.dispatchEvent(new CustomEvent('squish-change', { detail: { checked } }));
    target = checked ? max : min;
    wake();
  }
  const localX = clientX => {
    const rect = track.getBoundingClientRect();
    return (clientX - rect.left) * track.offsetWidth / rect.width;
  };
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || grip) return;
    grip = { id:event.pointerId, start:event.clientX, grab:localX(event.clientX)-x,
      original:on(), moved:false, slop:event.pointerType === 'touch' ? 8 : 4 };
    button.setPointerCapture(event.pointerId);
    button.setAttribute('data-held', '');
    wake();
  });
  button.addEventListener('pointermove', event => {
    if (!grip || grip.id !== event.pointerId) return;
    if (Math.abs(event.clientX - grip.start) > grip.slop) grip.moved = true;
    if (!grip.moved) return;
    const next = clamp(localX(event.clientX) - grip.grab);
    velocity = (next - x) * 60;
    x = next;
    commit(x > mid);
    paint();
  });
  function release(event, cancelled = false) {
    if (!grip || event.pointerId !== grip.id) return;
    const previous = grip;
    grip = null;
    button.removeAttribute('data-held');
    if (button.hasPointerCapture(previous.id)) button.releasePointerCapture(previous.id);
    commit(cancelled ? previous.original : previous.moved ? on() : !on());
    skipClick = true;
    setTimeout(() => { skipClick = false; }, 0);
  }
  button.addEventListener('pointerup', event => release(event));
  ['pointercancel','lostpointercapture'].forEach(name => button.addEventListener(name, event => release(event, true)));
  button.addEventListener('keydown', event => {
    if (event.key === 'Escape' && grip) { event.preventDefault(); release({ pointerId:grip.id }, true); }
  });
  button.addEventListener('click', () => {
    if (skipClick) { skipClick = false; return; }
    commit(!on());
  });
  button.addEventListener('pointerenter', event => { hover = event.pointerType === 'mouse'; wake(); });
  button.addEventListener('pointerleave', () => { hover = false; wake(); });
  window.addEventListener('portfolio-theme-change', () => { target = on() ? max : min; wake(); });
  reduce.addEventListener('change', wake);
  paint();
});
