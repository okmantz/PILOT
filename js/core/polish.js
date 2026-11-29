/* Small, global usability helpers that apply to every screen.
   - Tab bars that are wider than the screen can be scrolled with the mouse wheel, by dragging, or by touch,
     show a soft fade on the side with more tabs, and keep the active tab in view. */
const ready = new WeakSet();
function enhanceTabs(root) {
  root.querySelectorAll('.tabs:not(.wrap)').forEach(el => {
    const upd = () => { const max = el.scrollWidth - el.clientWidth; el.classList.toggle('can-l', el.scrollLeft > 4); el.classList.toggle('can-r', max > 4 && el.scrollLeft < max - 4); };
    if (!ready.has(el)) {
      ready.add(el);
      el.addEventListener('scroll', upd, { passive: true });
      /* vertical mouse wheel scrolls the tab row sideways */
      el.addEventListener('wheel', e => { if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; el.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
      /* click-and-drag with a mouse */
      let down = 0, sx = 0, sl = 0, moved = false;
      el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = 1; moved = false; sx = e.clientX; sl = el.scrollLeft; });
      addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; el.classList.add('drag'); } if (moved) el.scrollLeft = sl - dx; });
      addEventListener('pointerup', () => { if (!down) return; down = 0; setTimeout(() => el.classList.remove('drag'), 0); });
      el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    }
    if (!el.dataset.fit) { el.dataset.fit = '1'; const on = el.querySelector('.tab.on'); if (on) el.scrollLeft = Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2); }
    upd();
  });
}
export function installPolish() {
  let t = 0; const run = () => { clearTimeout(t); t = setTimeout(() => enhanceTabs(document), 30); };
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', run); run();
}
