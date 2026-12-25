(() => {
  'use strict';

  const body = document.body;
  const envelopeBtn = document.getElementById('envelopeBtn');
  const letterStageWrap = document.getElementById('letterStageWrap');
  const letterSheetMaster = document.getElementById('letterSheetMaster');
  const foldTopSlot = document.getElementById('foldTopSlot');
  const foldBottomSlot = document.getElementById('foldBottomSlot');
  const bottomActions = document.getElementById('bottomActions');
  const recloseBtn = document.getElementById('recloseBtn');
  const musicBtn = document.getElementById('musicBtn');
  const bgmAudio = document.getElementById('bgmAudio');

  // Populate the 2 physical folded halves with 1:1 clones of the master letter sheet
  // so top 0-50% & bottom 50-100% unfold seamlessly in true 3D!
  function syncFoldClones() {
    foldTopSlot.innerHTML = '';
    foldBottomSlot.innerHTML = '';
    const cloneTop = letterSheetMaster.cloneNode(true);
    const cloneBot = letterSheetMaster.cloneNode(true);
    cloneTop.removeAttribute('id');
    cloneBot.removeAttribute('id');
    foldTopSlot.appendChild(cloneTop);
    foldBottomSlot.appendChild(cloneBot);
  }
  syncFoldClones();

  let stage = 'closed'; // closed | extracting | unfolding | opened
  let timers = [];

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  // =========================================================
  // 1. GENTLE WINTER NIGHT SNOWFALL
  // =========================================================
  const snowCanvas = document.getElementById('snowCanvas');
  const snowCtx = snowCanvas.getContext('2d');
  let snowFlakes = [];

  function resizeSnow() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = window.innerWidth * dpr;
    snowCanvas.height = window.innerHeight * dpr;
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initSnow() {
    const count = Math.min(60, Math.max(30, Math.floor(window.innerWidth / 25)));
    snowFlakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.9 + 0.7,
      vy: Math.random() * 0.48 + 0.2,
      vx: (Math.random() - 0.5) * 0.24,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.38 + 0.18,
    }));
  }

  function tickSnow(t) {
    snowCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const f of snowFlakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(t * 0.00075 + f.phase) * 0.22;
      if (f.y > window.innerHeight + 8) { f.y = -8; f.x = Math.random() * window.innerWidth; }
      if (f.x < -8) f.x = window.innerWidth + 8;
      if (f.x > window.innerWidth + 8) f.x = -8;
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = `rgba(255, 252, 244, ${f.alpha})`;
      snowCtx.fill();
    }
    requestAnimationFrame(tickSnow);
  }

  // =========================================================
  // 2. SEAMLESS LOOPING CHRISTMAS BGM + SOFT PAPER RUSTLE
  // =========================================================
  let musicEnabled = true;
  let audioStarted = false;
  const bgmTargetVol = 0.44;
  let loopFadeTimer = null;
  let isFadingLoop = false;

  function fadeAudioTo(target, durationMs, cb) {
    const startVol = bgmAudio.volume;
    const startT = performance.now();
    clearInterval(loopFadeTimer);
    loopFadeTimer = setInterval(() => {
      const p = Math.min(1, (performance.now() - startT) / durationMs);
      bgmAudio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * p));
      if (p >= 1) {
        clearInterval(loopFadeTimer);
        if (cb) cb();
      }
    }, 40);
  }

  bgmAudio.addEventListener('timeupdate', () => {
    if (!musicEnabled || bgmAudio.paused || isFadingLoop || !bgmAudio.duration) return;
    const remaining = bgmAudio.duration - bgmAudio.currentTime;
    if (remaining <= 2.3 && remaining > 0.1) {
      isFadingLoop = true;
      fadeAudioTo(0.01, 2000, () => {
        setTimeout(() => {
          if (!musicEnabled) { isFadingLoop = false; return; }
          bgmAudio.currentTime = 0;
          bgmAudio.play().then(() => {
            fadeAudioTo(bgmTargetVol, 1600, () => { isFadingLoop = false; });
          }).catch(() => { isFadingLoop = false; });
        }, 650);
      });
    }
  });

  bgmAudio.addEventListener('ended', () => {
    if (!musicEnabled) return;
    bgmAudio.currentTime = 0;
    bgmAudio.volume = 0.02;
    bgmAudio.play().then(() => fadeAudioTo(bgmTargetVol, 1600)).catch(() => {});
  });

  function startBgm() {
    if (!musicEnabled) return;
    bgmAudio.volume = 0.02;
    bgmAudio.play().then(() => {
      audioStarted = true;
      musicBtn.classList.add('playing');
      fadeAudioTo(bgmTargetVol, 1800);
    }).catch(() => {});
  }

  function toggleMusic() {
    if (bgmAudio.paused) {
      musicEnabled = true;
      startBgm();
    } else {
      musicEnabled = false;
      musicBtn.classList.remove('playing');
      fadeAudioTo(0, 400, () => bgmAudio.pause());
    }
  }

  musicBtn.addEventListener('click', toggleMusic);

  function playPaperSound(pitchStart = 950, pitchEnd = 2100, dur = 0.4) {
    if (!musicEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.12;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(pitchStart, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(pitchEnd, ctx.currentTime + dur);
      filter.Q.value = 1.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + dur * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (_) {}
  }

  document.addEventListener('WeixinJSBridgeReady', () => {
    if (audioStarted && musicEnabled && bgmAudio.paused) startBgm();
  }, false);

  // =========================================================
  // 3. TRUE 3-STAGE PHYSICAL UNSEAL -> EXTRACT FOLDED HALF -> 3D UNFOLD
  // =========================================================
  function openCard() {
    if (stage !== 'closed') return;
    clearTimers();

    // Beat 1: Quill pivots right, seal unlocks, envelope slides down, CLOSED HALF-HEIGHT FOLDED LETTER extracts upward!
    stage = 'extracting';
    body.setAttribute('data-stage', 'extracting');
    letterStageWrap.setAttribute('aria-hidden', 'false');
    playPaperSound(900, 1900, 0.42);
    startBgm();

    // Beat 2: Once folded half-sheet is clearly out & centered, physically UNFOLD its top half 180deg along center crease!
    timers.push(setTimeout(() => {
      if (stage !== 'extracting') return;
      stage = 'unfolding';
      body.setAttribute('data-stage', 'unfolding');
      playPaperSound(1250, 2600, 0.5);
    }, 940));

    // Beat 3: Once top half lays flat at 0deg, crossfade invisibly into seamless final letter sheet
    timers.push(setTimeout(() => {
      if (stage !== 'unfolding') return;
      stage = 'opened';
      body.setAttribute('data-stage', 'opened');
      bottomActions.setAttribute('aria-hidden', 'false');
    }, 2040));
  }

  function closeCard() {
    clearTimers();
    if (stage === 'closed') return;
    bottomActions.setAttribute('aria-hidden', 'true');

    // Fold paper back up neatly before tucking into envelope
    stage = 'extracting';
    body.setAttribute('data-stage', 'extracting');
    playPaperSound(1600, 800, 0.35);

    timers.push(setTimeout(() => {
      stage = 'closed';
      body.setAttribute('data-stage', 'closed');
      letterStageWrap.setAttribute('aria-hidden', 'true');
    }, 760));
  }

  envelopeBtn.addEventListener('click', openCard);
  envelopeBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCard();
    }
  });

  recloseBtn.addEventListener('click', closeCard);

  // =========================================================
  // 4. INIT & PREVIEW SNAPSHOT MODES (closed | extracting | midfold | opened)
  // =========================================================
  const params = new URLSearchParams(window.location.search);
  const preview = params.get('preview');

  if (preview) {
    body.classList.add('no-transition');
    if (preview === 'extracting') {
      stage = 'extracting';
      body.setAttribute('data-stage', 'extracting');
      letterStageWrap.setAttribute('aria-hidden', 'false');
    } else if (preview === 'midfold') {
      // Freeze halfway through the real 3D crease unfold (rotateX = -68deg!)
      stage = 'unfolding';
      body.setAttribute('data-stage', 'unfolding');
      letterStageWrap.setAttribute('aria-hidden', 'false');
      document.getElementById('foldTop').style.transform = 'translateZ(1px) rotateX(-64deg)';
    } else if (preview === 'opened') {
      stage = 'opened';
      body.setAttribute('data-stage', 'opened');
      letterStageWrap.setAttribute('aria-hidden', 'false');
      bottomActions.setAttribute('aria-hidden', 'false');
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => body.classList.remove('no-transition'));
    });
  }

  resizeSnow();
  initSnow();
  requestAnimationFrame(tickSnow);
  window.addEventListener('resize', () => {
    resizeSnow();
    initSnow();
  });
})();
