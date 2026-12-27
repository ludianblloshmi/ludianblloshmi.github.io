/* Opening screen: Alt+Q (a tap on the magnifier on a touch screen) opens the search, the name is typed, and the result opens the developer card. */
if (document.documentElement.classList.contains('opening')) {
  const root = document.documentElement, splash = document.querySelector('.splash');
  const svg = splash.querySelector('svg'), grid = splash.querySelector('.tiles'), panel = splash.querySelector('.panel');

  // Centre lines of the letters, 100 high. Drawn in layers of decreasing width, they become double outlines.
  const letters = [
    ['M0 0V100H54', 54], ['M0 0V74L26 100H46L72 74V0', 72], ['M0 50V0H44L72 28V72L44 100H0V49', 72],
    ['M0 0V100', 0], ['M0 100V28L26 0H46L72 28V100M0 64H72', 72], ['M0 100V0H12L60 100H72V0', 72]
  ];
  let x = 16;
  const ends = [0];
  const paths = letters.map(([d, w], n) => {
    const path = `<path pathLength="1" style="--n:${n}" transform="translate(${x} 16)" d="${d}"/>`;
    ends.push(x + w + 25);
    x += w + 48;
    return path;
  }).join('');
  svg.setAttribute('viewBox', `0 0 ${x - 32} 132`);
  svg.innerHTML = ['a', 'b', 'c', 'd', 'run'].map(c => `<g class="${c}">${paths}</g>`).join('') + '<rect class="caret" width="4" height="132"/>';

  // The caret follows the letters: one every 240 ms, each time when that letter is about half drawn (see style.css)
  svg.getAnimations({ subtree: true }); // starts the letters now, so that the caret stays with them on a slow connection
  svg.lastChild.animate(
    [...ends, ends.at(-1)].map((end, i) => ({ transform: `translate(${end}px)`, offset: i / ends.length, easing: 'steps(1, end)' })),
    { duration: ends.length * 240, delay: 880, fill: 'both' });

  // Role Center tiles in the background; the one under the pointer lights up
  const cols = Math.max(4, Math.min(11, Math.round(innerWidth / 150))), rows = Math.max(4, Math.round(innerHeight / (innerWidth / cols)));
  grid.style.setProperty('--cols', cols);
  grid.style.setProperty('--rows', rows);
  grid.innerHTML = Array.from({ length: cols * rows }, (_, i) =>
    `<i style="--far:${Math.hypot(i % cols - (cols - 1) / 2, Math.floor(i / cols) - (rows - 1) / 2).toFixed(2)}"></i>`).join('');
  let lit;
  splash.addEventListener('pointermove', e => {
    const tile = grid.children[Math.floor(e.clientY / innerHeight * rows) * cols + Math.floor(e.clientX / innerWidth * cols)];
    if (tile === lit) return;
    lit?.classList.remove('lit');
    (lit = tile)?.classList.add('lit');
  });

  if (matchMedia('(pointer: coarse)').matches) splash.querySelector('.wait').textContent = 'Tap to skip';

  // Opens the page after 3.5 seconds, or earlier on a click, key, scroll or tap, but never before the page has loaded
  const skip = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  const leave = () => {
    clearTimeout(timer);
    skip.forEach(t => removeEventListener(t, leave));
    if (document.readyState === 'loading') return document.addEventListener('DOMContentLoaded', leave);
    // The search window, now empty, becomes the developer card of the page. On a phone the card is further down: there it only fades.
    const from = panel.getBoundingClientRect(), to = document.querySelector('#win').getBoundingClientRect();
    const inView = to.top < innerHeight * .6;
    const there = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
    if (inView) {
      panel.animate([
        { transform: 'none', opacity: 1, easing: 'cubic-bezier(.6,0,.2,1)' },
        { transform: there, opacity: 1, offset: .7, easing: 'ease-out' },
        { transform: there, opacity: 0 }
      ], { duration: 1000, delay: 100, fill: 'forwards' });
      panel.animate({ backgroundColor: ['#fff', '#d4d0c8'] }, { duration: 700, delay: 100, fill: 'forwards' }); // the gray of the first version
    } else panel.animate({ opacity: [1, 0], translate: ['none', '0 -20px'] }, { duration: 400, easing: 'ease-in', fill: 'forwards' });
    splash.classList.add('leave');
    root.classList.remove('opening');
    setTimeout(() => document.dispatchEvent(new Event('opened')), 600); // the versions start when the card is there
    setTimeout(() => splash.remove(), 1200);
  };
  const timer = setTimeout(leave, 3500);
  skip.forEach(t => addEventListener(t, leave, { passive: true }));
}
