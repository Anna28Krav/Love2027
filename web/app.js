'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let opened = false;
let typedStarted = false;
let typingTimer = null;

let introTimers = [];
let inkFrame = 0;
let inkResolve = null;
let introRun = 0;

function introAt(fn, ms) {
  const run = introRun;

  const timer = setTimeout(() => {
    if (run === introRun) fn();
  }, reduce ? Math.min(ms, 180) : ms);

  introTimers.push(timer);
}

function cancelInk() {
  cancelAnimationFrame(inkFrame);

  if (inkResolve) {
    const resolve = inkResolve;
    inkResolve = null;
    resolve(false);
  }
}

function drawMonogram() {
  cancelInk();

  const paths = $$('.ink-stroke');
  const nib = $('.quill-tip');

  paths.forEach(p => {
    const length = p.getTotalLength();
    p.style.strokeDasharray = length;
    p.style.strokeDashoffset = length;
    p.style.fillOpacity = '0';
    p.style.opacity = '1';
  });

  return new Promise(resolve => {
    inkResolve = resolve;

    function complete() {
      paths.forEach(p => {
        p.style.strokeDashoffset = '0';
        p.style.fillOpacity = '1';
        p.style.opacity = '1';
      });

      nib.style.opacity = '0';
      inkResolve = null;
      resolve(true);
    }

    if (reduce || !paths.length) {
      complete();
      return;
    }

    const durations = [1100, 350, 1400];
    let index = 0;
    let start = null;

    function stroke(time) {
      if (start === null) start = time;

      const p = paths[index];

      if (!p) {
        complete();
        return;
      }

      const length = p.getTotalLength();
      const progress = Math.min(
        1,
        (time - start) / (durations[index] || 1100)
      );

      p.style.strokeDashoffset = String(length * (1 - progress));
      p.style.fillOpacity = String(
        Math.max(0, (progress - 0.78) / 0.22)
      );

      const point = p.getPointAtLength(length * progress);
      const matrix = p.getScreenCTM();
      const root = $('#inkMonogram').getBoundingClientRect();

      if (matrix) {
        nib.style.left =
          (
            matrix.a * point.x +
            matrix.c * point.y +
            matrix.e -
            root.left
          ) + 'px';

        nib.style.top =
          (
            matrix.b * point.x +
            matrix.d * point.y +
            matrix.f -
            root.top
          ) + 'px';
      }

      nib.style.opacity = '.8';

      if (progress >= 1) {
        p.style.strokeDashoffset = '0';
        p.style.fillOpacity = '1';

        index++;
        start = time;

        if (index === paths.length) {
          complete();
          return;
        }
      }

      inkFrame = requestAnimationFrame(stroke);
    }

    inkFrame = requestAnimationFrame(stroke);
  });
}

function finishIntro() {
  $('#loader').hidden = true;
  $('#gate').hidden = true;

  document.body.classList.remove('sealed');

  $('main').inert = false;
  $('header').inert = false;

  scrollScene();
}

async function openStory() {
  if (opened) return;

  opened = true;
  $('#seal').disabled = true;

  const run = ++introRun;

  const { waitForAssets } = await import('./asset-readiness.js?v=1');

  await waitForAssets(document);

  if (run !== introRun) return;

  $('#gate').classList.add('unsealing');
  $('#loader').hidden = false;
  $('.loading-center').hidden = true;

  if (reduce) {
    $('#gate').hidden = true;
    $('#loader').classList.add('clouding', 'linking');
    $('.loading-center').hidden = false;

    const drawn = await drawMonogram();

    if (drawn && run === introRun) {
      introAt(finishIntro, 200);
    }

    return;
  }

  introAt(() => {
    $('#gate').classList.add('doors-open');
    $('#loader').classList.add('clouding');
  }, 1250);

  introAt(() => {
    $('#gate').hidden = true;
    $('#loader').classList.add('linking');
    $('.loading-center').hidden = false;
  }, 3650);

  let writingReady = Promise.resolve(false);

  introAt(() => {
    $('#loader').classList.add('writing');
    writingReady = drawMonogram();
  }, 4700);

  introAt(async () => {
    const drawn = await writingReady;

    if (!drawn || run !== introRun) return;

    // Готовая надпись остаётся видимой перед раскрытием страницы.
    introAt(() => {
      $('.loading-center').hidden = true;
      $('#loader').classList.add('finished');
      introAt(finishIntro, 2150);
    }, 500);
  }, 8350);
}

$('#seal').addEventListener('click', openStory);

function replay() {
  introRun++;

  introTimers.forEach(clearTimeout);
  introTimers = [];

  cancelInk();

  window.scrollTo({
    top: 0,
    behavior: 'instant'
  });

  opened = false;

  $('#seal').disabled = false;
  $('#gate').hidden = false;
  $('#gate').className = '';

  $('#loader').hidden = true;
  $('#loader').className = '';

  $('.loading-center').style.opacity = '0';

  $$('.ink-stroke').forEach(p => {
    p.style.opacity = '0';
    p.style.fillOpacity = '0';
  });

  $('.quill-tip').style.opacity = '0';

  document.body.classList.add('sealed');

  $('main').inert = true;
  $('header').inert = true;

  setMenu(false);
}

$('#replay').onclick = replay;

function setMenu(on) {
  $('#menu').classList.toggle('open', on);
  $('#menu').inert = !on;
  $('.menu-shade').hidden = !on;

  $('#menuToggle').setAttribute('aria-expanded', String(on));

  if (on) {
    $('#closeMenu').focus();
  } else {
    $('#menuToggle').focus({ preventScroll: true });
  }
}

$('#menuToggle').onclick = () => {
  setMenu(!$('#menu').classList.contains('open'));
};

$('#closeMenu').onclick = () => setMenu(false);
$('.menu-shade').onclick = () => setMenu(false);

$$('nav a').forEach(a => {
  a.onclick = () => setMenu(false);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setMenu(false);
});

const heroStage = $('.hero-stage');
const hero = $('.hero');
const landing = $('.portrait-landing');

function scrollScene() {
  const y = window.scrollY;
  const heroRect = hero.getBoundingClientRect();
  const stageWidth = heroStage.offsetWidth;

  const dockWidth = landing.offsetWidth * 0.96;
  const targetScale = Math.min(0.94, dockWidth / stageWidth);

  landing.style.height =
    (heroStage.offsetHeight * targetScale + 22) + 'px';

  const dock = landing.getBoundingClientRect();
  const start = hero.offsetHeight * 0.10;
  const end = hero.offsetHeight * 0.88;

  const linear = Math.max(
    0,
    Math.min(1, (y - start) / (end - start))
  );

  const t = linear * linear * (3 - 2 * linear);

  const originLeft = heroRect.left + heroStage.offsetLeft;
  const originTop = heroRect.top + y + heroStage.offsetTop;

  const targetLeft =
    dock.left +
    (landing.offsetWidth - stageWidth * targetScale) / 2;

  const targetTop = dock.top + y;

  heroStage.style.transform =
    `translate(${(targetLeft - originLeft) * t}px,` +
    `${(targetTop - originTop) * t}px) ` +
    `scale(${1 + (targetScale - 1) * t})`;

  heroStage.style.opacity = '1';

  if (
    linear > 0.58 &&
    !document.body.classList.contains('sealed') &&
    !typedStarted
  ) {
    typeText();
  }
}

let ticking = false;

addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      scrollScene();
      ticking = false;
    });

    ticking = true;
  }
}, { passive: true });

addEventListener('resize', scrollScene);

scrollScene();

const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');

      if (e.target.id === 'typed') typeText();

      io.unobserve(e.target);
    }
  });
}, { threshold: 0.18 });

$$('.reveal,.ribbon-art').forEach(el => io.observe(el));

function typeText() {
  if (typedStarted) return;

  typedStarted = true;

  const el = $('#typed');
  const str = el.dataset.text;

  let i = 0;

  el.classList.add('typing');

  typingTimer = setInterval(() => {
    el.textContent = str.slice(0, ++i);

    if (i >= str.length) finishText();
  }, reduce ? 1 : 32);
}

function finishText() {
  clearInterval(typingTimer);

  typedStarted = true;

  $('#typed').textContent = $('#typed').dataset.text;
  $('#typed').classList.remove('typing');
  $('#showText').hidden = true;
}

$('#showText').onclick = finishText;

// Замена фотографий первой главы сохраняется в этом браузере.
$$('[data-photo]').forEach(label => {
  const input = label.querySelector('input');

  label.tabIndex = 0;
  label.setAttribute('role', 'button');
  label.setAttribute('aria-label', 'Добавить или заменить фотографию');

  label.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });

  const key =
    'ar-photo-' +
    label.dataset.photo +
    (label.dataset.photo === 'main' ? '-selected-v2' : '');

  try {
    const saved = localStorage.getItem(key);

    if (saved) {
      label.style.backgroundImage = `url("${saved}")`;
      label.classList.add('has-photo');
    }
  } catch {}

  input.onchange = () => {
    const file = input.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      const im = new Image();

      im.onload = () => {
        const canvas = document.createElement('canvas');

        const k = Math.min(
          1,
          1100 / Math.max(im.width, im.height)
        );

        canvas.width = im.width * k;
        canvas.height = im.height * k;

        canvas.getContext('2d').drawImage(
          im,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const data = canvas.toDataURL('image/jpeg', 0.86);

        label.style.backgroundImage = `url("${data}")`;
        label.classList.add('has-photo');

        try {
          localStorage.setItem(key, data);
        } catch {}
      };

      im.src = reader.result;
    };

    reader.readAsDataURL(file);
  };
});

let silverKeyTimer;

$('#box').onclick = () => {
  if (
    $('#yes').getAttribute('aria-pressed') !== 'true' ||
    $('#box').classList.contains('open')
  ) {
    return;
  }

  $('#box').classList.add('open');

  clearTimeout(silverKeyTimer);

  silverKeyTimer = setTimeout(() => {
    if ($('#box').classList.contains('open')) {
      $('#next').hidden = false;
      document.dispatchEvent(new CustomEvent('open-new-year'));
    }
  }, reduce ? 0 : 3900);
};

document.addEventListener('close-new-year', () => {
  clearTimeout(silverKeyTimer);

  $('#box').classList.remove('open');
  $('#next').hidden = true;
});

$('main').inert = true;
$('header').inert = true;

// Вытягивание фотографий.
(() => {
  const machine = $('#photoMachine');
  const windowEl = $('#filmWindow');
  const strip = $('#photoStrip');
  const tab = $('#pullPhotos');
  const tools = $('#filmTools');
  const count = $('#filmCount');

  let pull = 0;
  let drag = null;
  let motion = 0;
  let auto = 0;
  let ignoreClickUntil = 0;

  const maxPull = () => strip.scrollHeight;

  function paint(value) {
    pull = Math.max(0, Math.min(maxPull(), value));

    machine.style.setProperty('--pull', pull + 'px');
    tab.setAttribute('aria-expanded', String(pull > 3));

    tools.hidden = pull < 20;

    const frames = [...strip.children];

    let shown = 0;
    let total = 0;

    for (const f of frames) {
      const height = f.getBoundingClientRect().height;

      total += height;

      if (pull > total - height + 20) shown++;
    }

    count.textContent = shown + ' / 10';
  }

  function animateTo(value) {
    cancelAnimationFrame(motion);

    const from = pull;
    const target = Math.max(0, Math.min(maxPull(), value));
    const start = performance.now();
    const duration = reduce ? 0 : 650;

    function tick(t) {
      const p = duration
        ? Math.min(1, (t - start) / duration)
        : 1;

      paint(
        from +
        (target - from) * (1 - Math.pow(1 - p, 3))
      );

      if (p < 1) motion = requestAnimationFrame(tick);
    }

    motion = requestAnimationFrame(tick);
  }

  function nextPhoto() {
    let sum = 0;

    for (const f of strip.children) {
      sum += f.getBoundingClientRect().height;

      if (sum > pull + 8) {
        animateTo(sum);
        return;
      }
    }

    animateTo(0);
  }

  function updateDrag() {
    if (!drag) return;

    paint(
      drag.startPull +
      drag.y +
      scrollY -
      drag.startPageY
    );
  }

  function autoScroll() {
    if (!drag) return;

    const edge = 85;

    let dy = 0;

    if (drag.y > innerHeight - edge) {
      dy = Math.min(
        12,
        (drag.y - innerHeight + edge) / 5
      );
    } else if (drag.y < edge) {
      dy = -Math.min(12, (edge - drag.y) / 5);
    }

    if (dy) {
      scrollBy(0, dy);
      updateDrag();
    }

    auto = requestAnimationFrame(autoScroll);
  }

  machine.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.film-tools')) return;
    if (!e.target.closest('#pullPhotos,#filmWindow')) return;

    cancelAnimationFrame(motion);

    drag = {
      id: e.pointerId,
      startPull: pull,
      startPageY: e.clientY + scrollY,
      y: e.clientY,
      moved: false
    };

    machine.setPointerCapture(e.pointerId);
    machine.classList.add('is-dragging');

    cancelAnimationFrame(auto);
    auto = requestAnimationFrame(autoScroll);

    e.preventDefault();
  });

  machine.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;

    drag.y = e.clientY;

    if (Math.abs(drag.y + scrollY - drag.startPageY) > 5) {
      drag.moved = true;
    }

    updateDrag();
    e.preventDefault();
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;

    const moved = drag.moved;

    drag = null;

    cancelAnimationFrame(auto);
    machine.classList.remove('is-dragging');

    if (machine.hasPointerCapture(e.pointerId)) {
      machine.releasePointerCapture(e.pointerId);
    }

    ignoreClickUntil = performance.now() + 400;

    if (!moved && e.type === 'pointerup') nextPhoto();
  }

  machine.addEventListener('pointerup', release);
  machine.addEventListener('pointercancel', release);

  machine.addEventListener('lostpointercapture', () => {
    drag = null;

    cancelAnimationFrame(auto);
    machine.classList.remove('is-dragging');
  });

  tab.addEventListener('click', () => {
    if (performance.now() > ignoreClickUntil) nextPhoto();
  });

  tab.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      nextPhoto();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      animateTo(pull - 260);
    } else if (e.key === 'Home') {
      e.preventDefault();
      animateTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      animateTo(maxPull());
    }
  });

  $('#foldPhotos').onclick = () => animateTo(0);

  addEventListener('resize', () => paint(pull));

  paint(0);
})();

// Открытие конверта.
(() => {
  const stage = $('#letterStage');
  const seal = $('#openLetter');
  const paper = $('#paperPreview');
  const actions = $('#letterPreviewActions');
  const hint = $('#letterActionHint');
  const dialog = $('#letterDialog');

  let state = 'sealed';
  let lift = 0;
  let gesture = null;
  let timers = [];
  let ignoreClick = 0;

  const later = (fn, ms) => {
    timers.push(setTimeout(fn, reduce ? 0 : ms));
  };

  function setLift(value) {
    lift = Math.max(
      25,
      Math.min(stage.clientWidth * 0.43, value)
    );

    stage.style.setProperty('--letter-lift', lift + 'px');
  }

  function openEnvelope() {
    if (state !== 'sealed') return;

    state = 'opening';
    seal.disabled = true;

    stage.classList.add('unsealing');
    hint.textContent = '';

    later(() => {
      stage.classList.add('flap-open');
    }, 700);

    later(() => {
      stage.classList.add('show-paper');

      setLift(stage.clientWidth * 0.27);

      paper.disabled = false;
      actions.hidden = false;
      state = 'open';
    }, 1800);
  }

  function readLetter() {
    if (state !== 'open' || dialog.open) return;

    dialog.showModal();
  }

  function closeLetter() {
    dialog.close();
    paper.focus({ preventScroll: true });
  }

  function fold() {
    timers.forEach(clearTimeout);
    timers = [];

    paper.disabled = true;
    actions.hidden = true;

    stage.classList.remove('show-paper');

    setLift(25);

    later(() => {
      stage.classList.remove('flap-open');
    }, 450);

    later(() => {
      stage.classList.remove('unsealing');
      state = 'sealed';
      seal.disabled = false;
      hint.textContent = '';
    }, 1900);
  }

  seal.onclick = openEnvelope;
  $('#readFullLetter').onclick = readLetter;
  $('#foldEnvelope').onclick = fold;

  paper.addEventListener('pointerdown', e => {
    if (state !== 'open' || e.button !== 0) return;

    gesture = {
      id: e.pointerId,
      y: e.clientY,
      lift,
      moved: false
    };

    paper.setPointerCapture(e.pointerId);
    stage.classList.add('paper-dragging');

    e.preventDefault();
  });

  paper.addEventListener('pointermove', e => {
    if (!gesture || e.pointerId !== gesture.id) return;

    const delta = gesture.y - e.clientY;

    if (Math.abs(delta) > 5) gesture.moved = true;

    setLift(gesture.lift + delta);

    e.preventDefault();
  });

  function release(e) {
    if (!gesture || e.pointerId !== gesture.id) return;

    const moved = gesture.moved;

    gesture = null;

    stage.classList.remove('paper-dragging');

    if (paper.hasPointerCapture(e.pointerId)) {
      paper.releasePointerCapture(e.pointerId);
    }

    ignoreClick = performance.now() + 400;

    if (!moved && e.type === 'pointerup') readLetter();
  }

  paper.addEventListener('pointerup', release);
  paper.addEventListener('pointercancel', release);

  paper.addEventListener('lostpointercapture', () => {
    gesture = null;
    stage.classList.remove('paper-dragging');
  });

  paper.onclick = () => {
    if (performance.now() > ignoreClick) readLetter();
  };

  paper.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setLift(lift + 25);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setLift(lift - 25);
    }
  });

  $('#closeLetter').onclick = closeLetter;

  dialog.onclick = e => {
    if (e.target === dialog) closeLetter();
  };
})();

// Музыка и голосовые записи.
(() => {
  const audio = $('#storyAudio');
  const music = $('#music');
  const record = $('#record');
  const playButton = $('#playMusic');
  const list = $('#audioList');
  const toggle = $('#audioToggle');
  const status = $('#audioStatus');

  const tracks = {
    'melody-0': {
      title: 'Тепло между нами',
      src: 'assets/audio/nasha-melodiya.mp3',
      cover: 'vinyl.webp',
      position: 0
    },
    'melody-1': {
      title: 'Ещё ближе',
      src: 'assets/audio/eshchyo-blizhe.mp3',
      cover: 'vinyl-trio.png',
      position: 0
    },
    'yes-0': {
      title: 'Я рада, что всё таки так',
      src: 'assets/audio/voice-yes-1.mp3',
      cover: 'vinyl-trio.png',
      position: 50
    },
    'yes-1': {
      title: 'Давай начнём с нас',
      src: 'assets/audio/voice-yes-2.mp3',
      cover: 'vinyl-trio.png',
      position: 100
    },
    'no-0': {
      title: 'Я услышала тебя',
      src: 'assets/audio/voice-no-1.mp3',
      cover: 'vinyl-trio.png',
      position: 50
    },
    'no-1': {
      title: 'Мне тоже нужна ясность',
      src: 'assets/audio/voice-no-2.mp3',
      cover: 'vinyl-trio.png',
      position: 100
    }
  };

  let selected = 'melody-0';
  let answer = null;

  audio.volume = 0.65;

  function paintPlaying(on) {
    music.classList.toggle('playing', on);

    [record, playButton].forEach(el => {
      el.setAttribute('aria-pressed', String(on));
    });

    playButton.setAttribute(
      'aria-label',
      on ? 'Остановить запись' : 'Воспроизвести выбранную запись'
    );
  }

  function cover(el, t) {
    el.style.backgroundImage = 'url("assets/' + t.cover + '")';

    el.style.backgroundSize =
      t.cover === 'vinyl.webp' ? '100% 100%' : '300% 100%';

    el.style.backgroundPosition = t.position + '% 50%';
  }

  function closeList() {
    list.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    measureArticle();
  }

  async function play() {
    const t = tracks[selected];

    if (!t.src) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    status.hidden = true;

    try {
      await audio.play();
    } catch {
      status.textContent =
        'Не удалось включить запись. Нажми ещё раз.';

      status.hidden = false;
      paintPlaying(false);
    }
  }

  function select(id) {
    const t = tracks[id];

    if (!t) return;

    if (
      id.startsWith('yes-') && answer !== 'yes' ||
      id.startsWith('no-') && answer !== 'no'
    ) {
      return;
    }

    const resume = !audio.paused;

    audio.pause();

    selected = id;

    audio.volume = id.startsWith('melody-') ? 0.65 : 0.95;

    $('#trackName').textContent = t.title;

    cover(record, t);

    $$('[data-track]').forEach(b => {
      const on = b.dataset.track === id;

      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    record.setAttribute('aria-disabled', String(!t.src));
    playButton.setAttribute('aria-disabled', String(!t.src));

    status.hidden = Boolean(t.src);

    status.textContent = t.src
      ? ''
      : 'Это голосовое появится здесь после записи.';

    if (t.src) {
      audio.src = t.src;
      audio.load();

      if (resume) play();
    } else {
      audio.removeAttribute('src');
      audio.load();
      paintPlaying(false);
    }

    closeList();
  }

  $$('[data-track]').forEach(button => {
    cover(
      button.querySelector('.audio-cover'),
      tracks[button.dataset.track]
    );

    button.onclick = () => select(button.dataset.track);
  });

  function setAnswer(value) {
    answer = value;

    $$('[data-branch]').forEach(row => {
      row.hidden = row.dataset.branch !== value;
    });

    if (
      selected.startsWith('yes-') && value !== 'yes' ||
      selected.startsWith('no-') && value !== 'no'
    ) {
      select('melody-0');
    }

    measureArticle();
  }

  $('#yes').addEventListener('click', () => setAnswer('yes'));

  $('#later').addEventListener('click', () => {
    setAnswer('no');

    $('#joined').hidden = true;
    $('#yes').textContent = 'Да, попробуем';
  });

  $('#replay').addEventListener('click', () => {
    audio.pause();
    setAnswer(null);
  });

  playButton.onclick = play;
  record.onclick = play;

  audio.addEventListener('play', () => paintPlaying(true));
  audio.addEventListener('pause', () => paintPlaying(false));
  audio.addEventListener('ended', () => paintPlaying(false));

  audio.addEventListener('error', () => {
    if (tracks[selected].src) {
      status.textContent = 'Не удалось загрузить мелодию.';
      status.hidden = false;
      paintPlaying(false);
    }
  });

  toggle.onclick = () => {
    const on = list.hidden;

    list.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));

    measureArticle();
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeList();
  });

  setAnswer(null);
  select('melody-0');
})();

function measureArticle() {
  const column = $('#words .left-column');

  $('#words').style.setProperty(
    '--article-peek',
    (column.offsetHeight + 95) + 'px'
  );
}

(() => {
  const scene = $('#words');
  const layout = $('.words-layout');
  const collapse = $('#collapseMessage');
  const expand = $('#expandMessage');

  collapse.onclick = () => {
    const y =
      scene.getBoundingClientRect().top +
      scrollY -
      24;

    scene.classList.add('message-collapsed');

    collapse.hidden = true;
    expand.hidden = false;

    measureArticle();

    scrollTo({
      top: y,
      behavior: reduce ? 'instant' : 'smooth'
    });
  };

  expand.onclick = () => {
    scene.classList.remove('message-collapsed');
    collapse.hidden = false;
    expand.hidden = true;
  };

  new ResizeObserver(measureArticle).observe(
    $('#words .left-column')
  );

  addEventListener('resize', measureArticle);

  document.fonts.ready.then(() => {
    measureArticle();
    scrollScene();
  });

  measureArticle();
})();
