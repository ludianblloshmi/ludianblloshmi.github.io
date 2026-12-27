{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !still && window.gsap && window.Flip && window.ScrollTrigger;

  if (motion) gsap.registerPlugin(ScrollTrigger, Flip);

  /* ---------- The card that upgrades itself ---------- */
  const eras = [
    { id: 'classic', name: 'NAV 2009' },
    { id: 'nav13', name: 'NAV 2013' },
    { id: 'win', name: 'NAV 2016' },
    { id: 'nav17', name: 'NAV 2017' },
    { id: 'nav18', name: 'NAV 2018' },
    { id: 'bc14', name: 'BC 14' },
    { id: 'online', name: 'BC online' }
  ];
  const hero = $('#top'), slider = $('#version'), line = $('.track .line');
  const stops = $$('.track li');
  const pace = 1.1, glide = .75; // seconds per version in the opening run, and how long one change takes
  let now = -1, flip, sweep;

  $('.day').textContent = new Date().toLocaleDateString();

  function setEra(i, quiet) {
    if (i === now) return;
    flip?.progress(1);
    sweep?.progress(1);
    const state = motion && !quiet && Flip.getState('.acts a, .f, .fact, .gen .tab, .fasttabs a, .head');

    now = i;
    hero.dataset.era = eras[i].id;
    slider.value = i;
    slider.setAttribute('aria-valuetext', eras[i].name);
    line.style.setProperty('--v', i / (eras.length - 1));
    stops.forEach((s, n) => s.classList.toggle('on', n === i));

    if (state) {
      flip = Flip.from(state, { duration: glide, ease: 'power3.inOut', stagger: .012, onEnter: e => gsap.fromTo(e, { opacity: 0 }, { opacity: 1, duration: .5, delay: .4 }) });
      sweep = gsap.fromTo('.scan', { x: -10 }, { x: $('#win').offsetWidth + 10, duration: glide, ease: 'power2.inOut', clearProps: 'transform' });
    }
  }

  let play, inView;
  const stop = () => { inView?.disconnect(); play?.kill(); play = null; };
  slider.addEventListener('input', () => { stop(); setEra(+slider.value); });
  slider.addEventListener('pointerdown', stop);

  if (motion) {
    setEra(0, true);
    const start = () => { // on a phone the card is below the fold: the run waits until it can be seen
      inView = new IntersectionObserver(list => {
        if (!list.some(e => e.isIntersecting)) return;
        inView.disconnect();
        play = gsap.timeline({ delay: 1.1 });
        eras.slice(1).forEach((e, n) => play.call(setEra, [n + 1], n * pace));
      }, { threshold: .4 });
      inView.observe($('#win'));
    };
    if (document.documentElement.classList.contains('opening')) document.addEventListener('opened', start, { once: true });
    else start();
  } else {
    setEra(eras.length - 1, true);
  }

  /* ---------- Integrations: the cable goes from the chosen connection to the middle ---------- */
  const board = $('.board'), ports = $('.ports'), cable = $('.cable'), [loose, cord] = $$('path', cable), plug = { x: 0 };
  const hang = (path, x) => {
    const mid = cable.clientWidth / 2, h = cable.clientHeight;
    path.setAttribute('d', `M${x} -8C${x} ${h * .9} ${mid} ${h * .1} ${mid} ${h + 1}`);
  };
  const under = tab => tab.offsetLeft + tab.offsetWidth / 2, pull = () => hang(cord, plug.x);
  const plugIn = quick => {
    const x = under($('[aria-selected=true]', board));
    if (motion && !quick) gsap.to(plug, { x, duration: .5, ease: 'power3.inOut', overwrite: true, onUpdate: pull });
    else { plug.x = x; pull(); }
  };
  new ResizeObserver(() => plugIn(true)).observe(board);
  // The connection under the pointer shows where its cable would go.
  ports.addEventListener('pointerover', e => { const tab = e.target.closest('button'); if (tab) hang(loose, under(tab)); });

  // The shared values travel themselves: out of one side, through the connection, into the other side.
  let trip, picked;
  const send = () => {
    trip?.progress(1);
    if (!motion || board.classList.contains('hold')) return;
    const call = $('.call.on', board), way = call.dataset.way, both = way === 'both', base = board.getBoundingClientRect(), landed = new Map();
    const spot = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top }; };
    const mid = spot($('.joint', call)), half = .45;
    trip = gsap.timeline({ delay: .35 });
    const show = (e, at) => trip.fromTo(e, { opacity: 0 }, { opacity: 1, duration: .25, clearProps: 'opacity' }, at);
    const go = (from, to, at) => {
      const chip = board.appendChild(Object.assign(document.createElement('i'), { className: 'chip', textContent: from.textContent }));
      chip.setAttribute('aria-hidden', true);
      chip.style.font = getComputedStyle(from).font;
      trip.fromTo(chip, { xPercent: -50, yPercent: -50, ...spot(from), opacity: 0 }, { opacity: 1, duration: .08 }, at)
        .to(chip, { ...mid, scale: .8, duration: half, ease: 'power2.in' }, at + .08)
        .to(chip, { ...spot(to), scale: 1, duration: half, ease: 'power2.out', onComplete: () => chip.remove() }, at + .08 + half);
      if (to.matches('mark')) landed.set(way === 'out' ? to : to.closest('dd') || to, at + 2 * half);
    };
    let n = 0;
    $$('.raw [data-k]', call).forEach(raw => $$(`.rec [data-k="${raw.dataset.k}"]`, call).forEach(rec => {
      if (way === 'out' || raw.dataset.k === '0') go(rec, raw, n++ * .07);
      else go(raw, rec, (both ? 1.9 : 0) + n++ * .07);
    }));
    landed.forEach((at, e) => show(e, at));
    if (both) $$('.raw li', call).forEach((li, i) => show(li, [.9, 1.15, 1.3, 1.45, 1.7][i]));
    if (call.id === 'c-rest') show($('dl div:last-child dd', call), 1.6); // the difference is known once the plan is in
    // Once, after the first message: the other connections show that they can be picked too.
    if (!picked) trip.fromTo($$('[aria-selected=false]', ports), { '--ring': '0px' }, { '--ring': '8px', duration: .28, ease: 'power1.out', stagger: .09, repeat: 1, yoyo: true }, 2);
  };
  // A message waits until the page is in view, also when a link further down the site picked it.
  const sight = new IntersectionObserver(list => {
    if (!list.some(e => e.isIntersecting)) return;
    sight.disconnect();
    board.classList.remove('hold');
    send();
  }, { threshold: .3 });
  const wait = () => { trip?.progress(1); board.classList.add('hold'); sight.observe(board); };
  ports.addEventListener('pick', () => {
    const { top, bottom } = board.getBoundingClientRect();
    picked = true;
    plugIn();
    if (motion && (bottom < 0 || top > innerHeight)) wait();
    else send();
  });
  // On a phone the example is below the connections, so bring it into view.
  ports.addEventListener('click', e => {
    const calls = $('.calls');
    if (e.detail && calls.getBoundingClientRect().top > innerHeight * .6) calls.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  });
  // A longer example above the reader must not move the place the link goes to.
  $$('[data-tab]').forEach(a => a.addEventListener('click', () => {
    const root = document.documentElement;
    root.style.overflowAnchor = 'none';
    document.getElementById(a.dataset.tab).click();
    setTimeout(() => { root.style.overflowAnchor = ''; }, 2000);
  }));
  if (motion) wait();

  /* ---------- Scroll ---------- */
  if (motion) {
    if (window.Lenis && matchMedia('(pointer: fine)').matches) {
      const lenis = new Lenis({ autoRaf: false, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // The routes draw themselves when the map comes into view.
    if (matchMedia('(min-width: 601px)').matches) {
      gsap.fromTo('.map .way', { strokeDasharray: '1 1', strokeDashoffset: 1 },
        { strokeDashoffset: 0, autoRound: false, duration: 1.6, ease: 'power1.inOut', stagger: .22, scrollTrigger: { trigger: '.map', start: 'top 75%', once: true } });
    }

    // The career entries are posted from the first job to the current one, the years fill up and the totals add up with them.
    const totals = $$('.ex tfoot a'), sums = totals.map(a => ({ n: 0, end: +a.textContent, a }));
    const post = gsap.timeline({ scrollTrigger: { trigger: '.ex tbody', start: 'top 70%', once: true } });
    totals.forEach(a => { a.textContent = 0; });
    $$('.ex tbody tr').reverse().forEach((tr, i) => {
      const at = .1 + i * .42, cells = $$('td:nth-child(n+4)', tr);
      post.from(tr.cells, { opacity: 0, y: -14, duration: .45, ease: 'power2.out', clearProps: 'all' }, at);
      post.fromTo(tr, { '--in': 0 }, { '--in': 1, duration: .42, ease: 'none' }, at + .15);
      cells.forEach((td, c) => {
        const s = sums[c], to = (s.at = (s.at || 0) + +td.textContent);
        if (td.textContent) post.to(s, { n: to, duration: .36, ease: 'none', onUpdate: () => { s.a.textContent = Math.round(s.n); } }, at + .1);
      });
    });
    post.call(() => sums.forEach(s => { s.a.textContent = s.end; }));

    // The script prints its lines once; when the result appears, the same answer in the list moves with it.
    gsap.timeline({ scrollTrigger: { trigger: '.ps', start: 'top 75%', once: true } })
      .fromTo('.ps code', { clipPath: 'inset(0 -16px 100% -16px)' }, { clipPath: 'inset(0 -16px 0% -16px)', duration: 1.7, ease: 'steps(13)', clearProps: 'clipPath' }, .2)
      .from('.ans .g', { scale: 1.3, transformOrigin: '0 50%', duration: .5, ease: 'power2.out', immediateRender: false }, 1.25);

    // The certificates: a word in the heading gets its line, its certificate turns over, and the seal is printed and checked.
    const words = $$('.ce em'), issue = gsap.timeline({ scrollTrigger: { trigger: '.cues', start: 'top 75%', once: true }, defaults: { ease: 'power2.out' } });
    $$('.cues a').forEach((a, i) => {
      const at = .15 + i * .38, mid = { transformOrigin: '50% 50%' };
      if (words[i]) issue.fromTo(words[i], { '--in': 0 }, { '--in': 1, duration: .4, ease: 'power1.inOut' }, at);
      issue.from(a, { rotationX: -88, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%', duration: .6, clearProps: 'transform,transformOrigin,opacity' }, at + .12)
        .fromTo($('.seal use', a), { '--draw': 1.02 }, { '--draw': 0, duration: 1.1, ease: 'power1.inOut' }, at + .4)
        .from($('.seal circle', a), { ...mid, scale: 0, duration: .35, ease: 'back.out(1.8)' }, at + 1.15)
        .from($('.seal path', a), { ...mid, scale: .4, opacity: 0, duration: .25 }, at + 1.35);
    });
    issue.from('.ce .more div', { opacity: 0, x: -14, duration: .4, stagger: .08, clearProps: 'transform,opacity' }, .5);

    // The apps: a scan with its checks, a forecast that grows, a comparison. Then the lines of the tools run from left to right.
    const pop = { scale: 0, transformOrigin: '50% 50%', duration: .35, ease: 'back.out(1.8)' };
    gsap.timeline({ scrollTrigger: { trigger: '.apps', start: 'top 75%', once: true } })
      .from('.apps .beam', { scaleX: 0, transformOrigin: '0 50%', duration: .7, ease: 'power2.inOut' }, .1)
      .from('.apps .way', { scaleX: 0, transformOrigin: '0 50%', duration: .9, ease: 'none' }, .7)
      .from('.apps .step', { ...pop, stagger: .22 }, .8)
      .from('.apps :is(.past,.next) rect', { scaleY: 0, transformOrigin: '50% 100%', duration: .5, ease: 'power2.out', stagger: .07 }, .2)
      .from('.apps .need', { opacity: 0, x: -8, duration: .4, stagger: .18 }, 1)
      .from('.apps .same', { ...pop, stagger: .22 }, .6)
      .from('.apps .lost', { opacity: 0, duration: .4 }, 1.1)
      .fromTo('.tools li', { '--in': 0 }, { '--in': 1, duration: .8, ease: 'power1.inOut', stagger: .3 }, .4);
  }

  // "Active until" leaves by itself once the date has passed.
  $$('.cues time').forEach(t => { if (new Date(t.dateTime) < Date.now()) t.parentElement.hidden = true; });

  /* ---------- Menu: which page is open ---------- */
  const menu = $('.top'), links = $$('.top div a'), pages = [hero, ...$$('main section')];
  const paint = () => menu.classList.toggle('on', scrollY > 8);
  addEventListener('scroll', paint, { passive: true });
  paint();
  const middle = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    const id = { guarantee: 'upgrades', scripts: 'upgrades' }[e.target.id] || e.target.id; // pages without their own menu item
    links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const now = links.find(a => a.hash === '#' + id), row = links[0].parentElement;
    if (now && row.scrollWidth > row.clientWidth) row.scrollTo({ left: now.offsetLeft - row.offsetLeft - (row.clientWidth - now.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }), { rootMargin: '-50% 0px -50% 0px' });
  pages.forEach(p => middle.observe(p));

  /* ---------- Routes: on a wide screen one explanation at a time ---------- */
  const trips = $$('.trips>li'), marks = $$('.map g'), wide = matchMedia('(min-width: 941px)');
  const choose = li => {
    trips.forEach(t => {
      t.classList.toggle('on', t === li);
      $('button', t).setAttribute('aria-expanded', !wide.matches || t === li);
    });
    marks.forEach(g => g.classList.toggle('on', g.classList.contains(li.classList[0])));
  };
  const adapt = () => {
    trips.forEach(t => { $('button', t).disabled = !wide.matches; });
    choose(trips.find(t => t.classList.contains('on')));
  };
  trips.forEach(t => $('button', t).addEventListener('click', () => choose(t)));
  $$('.map g:not(.hub)').forEach(g => g.addEventListener('click', () => choose(trips.find(t => t.classList.contains(g.classList[0])))));
  wide.addEventListener('change', adapt);
  adapt();

  /* ---------- Tabs: screenshots of the Compare Wizard ---------- */
  $$('[role=tablist]').forEach(list => {
    const tabs = $$('[role=tab]', list);
    const show = t => {
      tabs.forEach(b => {
        const on = b === t;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).classList.toggle('on', on);
      });
      list.dispatchEvent(new Event('pick'));
    };
    tabs.forEach((b, n) => {
      b.addEventListener('click', () => show(b));
      b.addEventListener('keydown', e => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(n + step + tabs.length) % tabs.length];
        show(next);
        next.focus();
      });
    });
  });

  /* ---------- Contact ---------- */
  // Every topic changes the headline, the question in the dialog and the message behind it.
  const go = 'Planned go-live', bc = 'Business Central version', stage = 'Planning it, or stuck in it';
  const topics = {
    upgrade: { plan: 'an upgrade', stuck: 'in one', title: 'Business Central upgrade', about: 'an upgrade',
      ask: [stage, 'Version now', 'Version we want', 'Size of the database', 'Customizations and add-ons', go] },
    migration: { plan: 'a data migration', stuck: 'in one', title: 'Data migration to Business Central', about: 'a data migration',
      ask: [stage, 'System we use now', 'What has to move', 'Size of the data', 'On-premises or online', go] },
    implementation: { plan: 'an implementation', stuck: 'in one', title: 'Business Central implementation', about: 'an implementation',
      ask: [stage, 'What the company does', 'System we use now', 'Modules we need', 'Number of users', go] },
    integration: { plan: 'an integration', stuck: 'in one', title: 'Integration with Business Central', about: 'an integration',
      ask: [stage, 'System to connect', 'Data that goes in and out', 'How often', 'API, EDI or files', bc] },
    app: { plan: 'an AppSource app', stuck: 'in validation', title: 'Business Central extension or app', about: 'an extension or an app',
      ask: ['What it should do', 'For one company or for AppSource', 'What is there already', bc, 'Deadline'] },
    tests: { plan: 'automated tests', stuck: 'testing by hand', title: 'Automated tests for Business Central', about: 'automated tests',
      ask: ['What has to be tested', 'Tests we have now', 'Azure DevOps, GitHub or something else', bc] },
    speed: { plan: 'for speed', stuck: 'on a slow page', title: 'Business Central performance', about: 'performance',
      ask: ['What is slow', 'How long it takes now', 'Number of users', 'On-premises or online', bc] },
    other: { plan: 'something new', stuck: 'on something old', title: 'Business Central question', about: '',
      ask: ['My question or suggestion'] }
  };
  const co = $('#contact'), desk = $('#desk'), box = $('#box'), msg = $('#msg'), ask = $('#ask'), yes = $('#yes'), no = $('#no');
  const subject = $('#subject'), text = $('#text'), info = $('#info'), hint = info.textContent;
  const address = $('#mail').textContent, picks = $$('.topics input');
  const copyMsg = $('#copymsg'), copyLabel = copyMsg.textContent;
  let topic, tour;

  // The words that change roll up, the rest of the headline stays where it is.
  function roll(slot, words) {
    const old = slot.firstElementChild;
    if (old.textContent === words) return;
    slot.replaceChildren(Object.assign(document.createElement('i'), { textContent: words }));
    if (still) return;
    slot.append(old);
    const time = { duration: 450, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'backwards' };
    slot.firstElementChild.animate([{ transform: 'translateY(115%)' }, { transform: 'none' }], time);
    old.animate([{ transform: 'none' }, { transform: 'translateY(-125%)' }], time).onfinish = () => old.remove();
  }
  const link = () => { $('#open').href = `mailto:${address}?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(text.value.replace(/\n/g, '\r\n'))}`; };
  const question = () => {
    ask.innerHTML = `Do you want to start a conversation with Ludian Blloshmi${topic.about && ` about <b>${topic.about}</b>`}?`;
    no.textContent = 'No';
    yes.hidden = false;
  };
  function pick(name) {
    if (topic === topics[name]) return;
    const first = !topic;
    topic = topics[name];
    roll($('#plan'), topic.plan + ',');
    roll($('#stuck'), topic.stuck + '?');
    question();
    $('#title').textContent = topic.title;
    // Every topic keeps its own message: what a visitor typed is back when they return to that topic.
    subject.value = topic.subject || topic.title;
    text.value = topic.text || `Hi Ludian,\n\n${topic.about ? `I'd like to talk about ${topic.about}.\n\n` : ''}${topic.ask.map(q => q + ': ').join('\n')}`;
    text.scrollTop = 0;
    info.textContent = hint;
    copyMsg.textContent = copyLabel;
    link();
    if (!first && !still) (desk.classList.contains('ready') ? msg : box).animate([{ transform: 'scale(.96)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  function open(on) {
    desk.classList.toggle('ready', on);
    msg.inert = !on;
    box.inert = on;
    (on ? msg : yes).focus({ preventScroll: true });
  }

  pick(picks.find(p => p.checked).value);
  picks.forEach(p => {
    p.addEventListener('change', () => pick(p.value));
    // On a phone the dialog is below the topics, so bring it into view.
    p.parentElement.addEventListener('click', e => {
      if (e.target === p && e.detail && desk.getBoundingClientRect().top > innerHeight * .6) desk.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    });
  });
  yes.addEventListener('click', e => { e.preventDefault(); open(true); });
  $('#back').addEventListener('click', () => { question(); open(false); });
  no.addEventListener('click', () => {
    if (no.textContent !== 'No') return question();
    ask.textContent = 'Nothing was posted. You can come back to this page at any time.';
    no.textContent = 'Ask again';
    yes.hidden = true;
  });
  text.addEventListener('input', () => { topic.text = text.value; link(); });
  subject.addEventListener('input', () => { topic.subject = subject.value; link(); });
  $('#open').addEventListener('click', () => { info.textContent = 'No email app? Copy the message and send it to the address below.'; });

  // Once, when the section comes into view: show that the topics change the headline.
  const halt = () => { clearInterval(tour); tour = 0; ask.setAttribute('aria-live', 'polite'); };
  if (still) halt();
  else {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      if (tour === 0) return;
      const run = ['implementation', 'integration', 'upgrade'];
      tour = setInterval(() => {
        const next = run.shift();
        picks.find(p => p.value === next).checked = true;
        pick(next);
        if (!run.length) halt();
      }, 1600);
    }, { threshold: .55 });
    seen.observe($('.co .intro'));
    ['pointerdown', 'pointermove', 'focusin', 'keydown'].forEach(t => $('.talk').addEventListener(t, halt, { once: true }));
  }

  // Copy buttons say for a moment what they did. Without permission the text is selected instead.
  const copier = (button, value, select) => {
    const out = $('span', button) || button, label = out.textContent;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value());
        out.textContent = 'Copied';
      } catch {
        select();
        out.textContent = 'Selected, press Ctrl+C';
      }
      setTimeout(() => { out.textContent = label; }, 2500);
    });
  };
  copier($('#copy'), () => address, () => getSelection().selectAllChildren($('#mail')));
  copier(copyMsg, () => `${subject.value}\n\n${text.value}`, () => text.select());
}
