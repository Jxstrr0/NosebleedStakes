// How much to bet: always there beside Fold, Call and Raise when you can raise, so a bet is one tap, or a slide and a tap.
// Four ready-made sizes, a slider, and a button each side of it for one big blind at a time. No poker is decided here.
// The slider moves in proportion, not in dollars: the left half is the everyday sizes, and the right end is everything you have.
export function betBar(box, { sizes, at, min, max, step, cost, name }) {
  const bar = document.createElement('div'), raise = box.querySelector('.bet'), nice = v => Math.max(min, Math.min(max, v < step * 10 ? Math.round(v) : Math.round(v / step) * step)); let now = sizes[at].value;
  bar.className = 'size'; bar.innerHTML = `<div role="group" aria-label="How much">${sizes.map(s => `<button type="button">${s.text}</button>`).join('')}</div>
    <button type="button" aria-label="Less">−</button><input type="range" min="0" max="1000" aria-label="How much"><button type="button" aria-label="More">+</button>`;
  const ready = [...bar.firstChild.children], [, less, slider, more] = bar.children, span = Math.log(max / min) || 1;
  const show = v => { now = v; less.disabled = v <= min; more.disabled = v >= max; const x = Math.log(v / min) / span * 1000; slider.value = x; slider.style.setProperty('--at', `${x / 10}%`); slider.setAttribute('aria-valuetext', cost(v)); ready.forEach((b, i) => b.setAttribute('aria-pressed', sizes[i].value === v)); raise.innerHTML = `${name(v)}<small>${cost(v)}</small>`; };
  ready.forEach((b, i) => { b.onclick = () => show(sizes[i].value); }); less.onclick = () => show(nice(now - step)); more.onclick = () => show(nice(now + step));
  slider.oninput = () => { const v = +slider.value; show(v >= 1000 ? max : nice(min * Math.exp(v / 1000 * span))); };
  slider.onkeydown = e => { const go = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (go) { e.preventDefault(); show(nice(now + go * step)); } else if (e.key === 'Enter') raise.click(); };
  box.prepend(bar); show(now); return () => now;
}
