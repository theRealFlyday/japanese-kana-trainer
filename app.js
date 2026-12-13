(function () {
  const { seionRows, dakuonRows, yoonRows, seionList, dakuonList, yoonList, allList } = window.KANA_DATA;

  // ==================== APP STATE ====================
  const state = {
    mode: 'chart', // 'chart' | 'practice' | 'quiz'
    hideRomaji: false,
    speechRate: 1.0,

    // Chart state
    chartCategory: 'seion',
    chartScript: 'hiragana', // 'hiragana' | 'katakana' | 'both'
    rowPlayToken: 0,

    // Practice state
    practiceCat: 'seion',
    practiceScript: 'hiragana', // 'hiragana' | 'katakana'
    practiceItem: seionList[0],
    showTrace: true,
    practicedCounts: loadPracticedCounts(),

    // Quiz config & runtime
    quizCategories: new Set(['seion']),
    quizScript: 'hiragana', // 'hiragana' | 'katakana' | 'mixed'
    quizCount: '10',
    quizType: 'kana-to-romaji', // 'kana-to-romaji' | 'romaji-to-kana' | 'audio-to-kana' | 'dictation-write'
    quizAutoPlay: true,
    quizQuestions: [],
    quizIndex: 0,
    quizResults: [],
    quizStartTime: 0,
    quizAnswered: false,
  };

  function loadPracticedCounts() {
    try {
      const raw = localStorage.getItem('kana_dojo_practiced');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function savePracticedCounts() {
    try {
      localStorage.setItem('kana_dojo_practiced', JSON.stringify(state.practicedCounts));
    } catch {
      // Ignore storage errors
    }
  }

  // ==================== SPEECH SYNTHESIS & FALLBACK AUDIO ====================
  let jaVoice = null;
  let audioCtx = null;

  function pickJapaneseVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    jaVoice =
      voices.find((v) => v.lang === 'ja-JP' && /kyoko|otoya|haruka|nanami|google/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ja')) ||
      null;
  }

  if ('speechSynthesis' in window) {
    pickJapaneseVoice();
    window.speechSynthesis.addEventListener('voiceschanged', pickJapaneseVoice);
  } else {
    document.getElementById('speech-warning').classList.remove('hidden');
  }

  function playSoftChime(freq = 520, duration = 0.08) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio context restriction
    }
  }

  function speakKana(text, onEnd) {
    if (!text) return;
    if (!('speechSynthesis' in window)) {
      playSoftChime(540, 0.09);
      if (onEnd) setTimeout(onEnd, 350);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      if (jaVoice) utter.voice = jaVoice;
      utter.rate = state.speechRate;
      utter.pitch = 1.0;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        if (onEnd) onEnd();
      };

      utter.onend = done;
      utter.onerror = () => {
        playSoftChime(500, 0.07);
        done();
      };

      window.speechSynthesis.speak(utter);
      // Safety fallback in case browser speech engine does not fire onend
      setTimeout(done, 1800);
    } catch {
      playSoftChime(500, 0.07);
      if (onEnd) setTimeout(onEnd, 350);
    }
  }

  // ==================== HANDWRITING CANVAS FACTORY ====================
  function createDrawingCanvas(canvasEl, initialSize = 11, initialColor = '#1f2328') {
    const ctx = canvasEl.getContext('2d');
    const strokes = [];
    let currentStroke = null;
    let isDrawing = false;
    let brushSize = initialSize;
    let inkColor = initialColor;

    function getLogicalSize() {
      const rect = canvasEl.getBoundingClientRect();
      return rect.width || parseInt(canvasEl.getAttribute('width'), 10) || 380;
    }

    function resizeForDpi() {
      const dpr = Math.max(window.devicePixelRatio || 1, 1);
      const size = getLogicalSize();
      if (size <= 0) return;
      canvasEl.width = Math.round(size * dpr);
      canvasEl.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function drawGuideGrid(size) {
      ctx.clearRect(0, 0, size, size);

      // Subtle dashed 米字格 (cross + diagonal guides)
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 170, 154, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);

      // Vertical & horizontal center lines
      ctx.beginPath();
      ctx.moveTo(size / 2, 0);
      ctx.lineTo(size / 2, size);
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size, size / 2);
      ctx.stroke();

      // Diagonals (lighter)
      ctx.strokeStyle = 'rgba(180, 170, 154, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size, size);
      ctx.moveTo(size, 0);
      ctx.lineTo(0, size);
      ctx.stroke();

      // Inner margin box
      const pad = size * 0.1;
      ctx.strokeStyle = 'rgba(180, 170, 154, 0.28)';
      ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
      ctx.restore();
    }

    function drawStroke(stroke) {
      const pts = stroke.points;
      if (!pts.length) return;

      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, stroke.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.restore();
    }

    function redraw() {
      const size = getLogicalSize();
      drawGuideGrid(size);
      strokes.forEach(drawStroke);
      if (currentStroke) drawStroke(currentStroke);
    }

    function getPoint(e) {
      const rect = canvasEl.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    canvasEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      canvasEl.setPointerCapture(e.pointerId);
      isDrawing = true;
      currentStroke = {
        color: inkColor,
        size: brushSize,
        points: [getPoint(e)],
      };
      redraw();
    });

    canvasEl.addEventListener('pointermove', (e) => {
      if (!isDrawing || !currentStroke) return;
      e.preventDefault();
      const pt = getPoint(e);
      const pts = currentStroke.points;
      const prev = pts[pts.length - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
        pts.push(pt);
        redraw();
      }
    });

    function finishStroke(e) {
      if (!isDrawing) return;
      isDrawing = false;
      if (currentStroke) {
        strokes.push(currentStroke);
        currentStroke = null;
        redraw();
      }
      try {
        canvasEl.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    }

    canvasEl.addEventListener('pointerup', finishStroke);
    canvasEl.addEventListener('pointercancel', finishStroke);

    window.addEventListener('resize', resizeForDpi);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => resizeForDpi());
      ro.observe(canvasEl);
    }
    resizeForDpi();

    return {
      clear() {
        strokes.length = 0;
        currentStroke = null;
        redraw();
      },
      undo() {
        if (strokes.length > 0) {
          strokes.pop();
          redraw();
        }
      },
      setSize(size) {
        brushSize = size;
      },
      setColor(color) {
        inkColor = color;
      },
      getSize: getLogicalSize,
      resize: resizeForDpi,
      hasStrokes() {
        return strokes.length > 0;
      },
    };
  }

  const practiceCanvas = createDrawingCanvas(document.getElementById('practice-canvas'), 11, '#1f2328');
  const quizCanvas = createDrawingCanvas(document.getElementById('quiz-canvas'), 10, '#1f2328');

  // ==================== HEADER & GLOBAL CONTROLS ====================
  const modeTabs = document.querySelectorAll('.mode-tab');
  const modePanels = document.querySelectorAll('.mode-panel');

  function switchMode(mode) {
    state.mode = mode;
    state.rowPlayToken++;
    modeTabs.forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    modePanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `mode-${mode}`);
    });

    if (mode === 'practice') {
      requestAnimationFrame(() => practiceCanvas.resize());
      renderPracticeView();
    } else if (mode === 'quiz') {
      requestAnimationFrame(() => quizCanvas.resize());
    }
  }

  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  const toggleRomajiBtn = document.getElementById('toggle-romaji-btn');
  const romajiIcon = document.getElementById('romaji-icon');
  const romajiLabel = document.getElementById('romaji-label');

  function updateRomajiToggleUI() {
    document.body.classList.toggle('hide-romaji', state.hideRomaji);
    toggleRomajiBtn.classList.toggle('active', state.hideRomaji);
    romajiIcon.textContent = state.hideRomaji ? '🙈' : '👁';
    romajiLabel.textContent = state.hideRomaji ? '显示读音' : '隐藏读音';
  }

  toggleRomajiBtn.addEventListener('click', () => {
    state.hideRomaji = !state.hideRomaji;
    updateRomajiToggleUI();
  });

  const toggleSpeedBtn = document.getElementById('toggle-speed-btn');
  const speedLabel = document.getElementById('speed-label');
  toggleSpeedBtn.addEventListener('click', () => {
    state.speechRate = state.speechRate === 1.0 ? 0.68 : 1.0;
    speedLabel.textContent = state.speechRate === 1.0 ? '1.0x' : '0.7x 慢速';
  });

  // ==================== MODE 1: KANA CHART ====================
  const colHeadersEl = document.getElementById('chart-col-headers');
  const kanaGridContainer = document.getElementById('kana-grid-container');

  function getRowsForCategory(cat) {
    if (cat === 'dakuon') return dakuonRows;
    if (cat === 'yoon') return yoonRows;
    return seionRows;
  }

  function renderChart() {
    const rows = getRowsForCategory(state.chartCategory);
    const isYoon = state.chartCategory === 'yoon';
    const cols = isYoon ? ['ya 段', 'yu 段', 'yo 段'] : ['a 段', 'i 段', 'u 段', 'e 段', 'o 段'];

    colHeadersEl.className = `chart-col-headers ${isYoon ? 'cols-3' : 'cols-5'}`;
    colHeadersEl.innerHTML = cols.map((c) => `<div class="col-head">${c}</div>`).join('');

    kanaGridContainer.innerHTML = '';

    rows.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kana-row';

      const rowHeadBtn = document.createElement('button');
      rowHeadBtn.className = 'row-head-btn';
      rowHeadBtn.title = `连读 ${row.label}`;
      rowHeadBtn.innerHTML = `<span>${row.label}</span><span class="play-mini">▶ 连读</span>`;
      rowHeadBtn.addEventListener('click', () => playRowSequence(row, rowEl));

      const cellsEl = document.createElement('div');
      cellsEl.className = `row-cells ${isYoon ? 'cols-3' : 'cols-5'}`;

      row.items.forEach((item) => {
        if (!item) {
          const empty = document.createElement('div');
          empty.className = 'kana-empty';
          cellsEl.appendChild(empty);
          return;
        }

        const card = document.createElement('div');
        card.className = 'kana-card';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.dataset.kanaId = `${state.chartCategory}-${item.h}`;
        card.title = `${item.h} / ${item.k} (${item.r}) - 点击发音`;

        let glyphHtml = '';
        if (state.chartScript === 'hiragana') {
          glyphHtml = `<div class="kana-glyph">${item.h}</div>`;
        } else if (state.chartScript === 'katakana') {
          glyphHtml = `<div class="kana-glyph">${item.k}</div>`;
        } else {
          glyphHtml = `<div class="kana-glyph both"><span>${item.h}</span><span class="sub-kata">${item.k}</span></div>`;
        }

        card.innerHTML = `
          ${glyphHtml}
          <div class="kana-romaji">${item.r}</div>
          <button class="kana-write-jump" title="去手写练习 ${item.h}" aria-label="手写练习">✎</button>
        `;

        card.addEventListener('click', (e) => {
          if (e.target.closest('.kana-write-jump')) {
            e.stopPropagation();
            jumpToPractice(item, state.chartCategory);
            return;
          }
          state.rowPlayToken++;
          flashAndSpeakCard(card, item.h);
        });

        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            flashAndSpeakCard(card, item.h);
          }
        });

        cellsEl.appendChild(card);
      });

      rowEl.appendChild(rowHeadBtn);
      rowEl.appendChild(cellsEl);
      kanaGridContainer.appendChild(rowEl);
    });
  }

  function flashAndSpeakCard(cardEl, text) {
    document.querySelectorAll('.kana-card.speaking').forEach((el) => el.classList.remove('speaking'));
    cardEl.classList.add('speaking');
    speakKana(text, () => {
      cardEl.classList.remove('speaking');
    });
  }

  function playRowSequence(row, rowEl) {
    const token = ++state.rowPlayToken;
    const items = row.items.filter(Boolean);
    const cards = Array.from(rowEl.querySelectorAll('.kana-card'));

    function step(idx) {
      if (token !== state.rowPlayToken || idx >= items.length) {
        cards.forEach((c) => c.classList.remove('speaking'));
        return;
      }
      cards.forEach((c) => c.classList.remove('speaking'));
      if (cards[idx]) cards[idx].classList.add('speaking');
      speakKana(items[idx].h, () => {
        if (token === state.rowPlayToken) {
          setTimeout(() => step(idx + 1), 160);
        }
      });
    }

    step(0);
  }

  document.querySelectorAll('#chart-category-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.rowPlayToken++;
      state.chartCategory = btn.dataset.cat;
      document.querySelectorAll('#chart-category-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderChart();
    });
  });

  document.querySelectorAll('#chart-script-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chartScript = btn.dataset.script;
      document.querySelectorAll('#chart-script-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderChart();
    });
  });

  // ==================== MODE 2: HANDWRITING PRACTICE ====================
  const practiceBigChar = document.getElementById('practice-big-char');
  const practiceRomaji = document.getElementById('practice-romaji');
  const practicePair = document.getElementById('practice-pair');
  const practiceRowTag = document.getElementById('practice-row-tag');
  const practiceNote = document.getElementById('practice-note');
  const practiceTraceOverlay = document.getElementById('practice-trace-overlay');
  const practiceTraceBtn = document.getElementById('practice-trace-btn');
  const practiceScriptBtn = document.getElementById('practice-script-btn');
  const practiceCountEl = document.getElementById('practice-count');
  const practicePickerGrid = document.getElementById('practice-picker-grid');

  function getCategoryList(cat) {
    if (cat === 'dakuon') return dakuonList;
    if (cat === 'yoon') return yoonList;
    return seionList;
  }

  function getCatLabel(cat) {
    if (cat === 'dakuon') return '浊音·半浊音';
    if (cat === 'yoon') return '拗音';
    return '清音';
  }

  function jumpToPractice(item, cat) {
    state.practiceCat = cat || item.category || 'seion';
    if (state.chartScript === 'katakana') {
      state.practiceScript = 'katakana';
    } else if (state.chartScript === 'hiragana') {
      state.practiceScript = 'hiragana';
    }
    const list = getCategoryList(state.practiceCat);
    state.practiceItem = list.find((x) => x.h === item.h) || item;

    document.querySelectorAll('#practice-cat-seg .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === state.practiceCat);
    });

    practiceCanvas.clear();
    switchMode('practice');
  }

  function renderPracticeView() {
    const item = state.practiceItem;
    const isKata = state.practiceScript === 'katakana';
    const activeGlyph = isKata ? item.k : item.h;
    const pairGlyph = isKata ? `平假名：${item.h}` : `片假名：${item.k}`;

    practiceBigChar.textContent = activeGlyph;
    practiceRomaji.textContent = item.r;
    practicePair.textContent = pairGlyph;
    practiceRowTag.textContent = `${item.row} · ${getCatLabel(state.practiceCat)}`;
    practiceNote.textContent = item.note
      ? `提示：${item.note}。点击大字或按空格键聆听发音。`
      : '点击左侧大字或按空格键聆听标准发音，在米字格内临摹或关闭描红默写。';

    practiceScriptBtn.textContent = isKata ? '切换平假名' : '切换片假名';
    practiceTraceOverlay.textContent = activeGlyph;
    const practiceSize = practiceCanvas.getSize();
    practiceTraceOverlay.style.fontSize = `${Math.round(practiceSize * (activeGlyph.length > 1 ? 0.45 : 0.64))}px`;
    practiceTraceOverlay.classList.toggle('hidden', !state.showTrace);

    practiceTraceBtn.textContent = `描红底字：${state.showTrace ? '开' : '关'}`;
    practiceTraceBtn.classList.toggle('active', state.showTrace);

    const key = `${item.id}-${state.practiceScript}`;
    practiceCountEl.textContent = state.practicedCounts[key] || 0;

    renderPracticePicker();
  }

  function renderPracticePicker() {
    const list = getCategoryList(state.practiceCat);
    const isKata = state.practiceScript === 'katakana';
    practicePickerGrid.className = 'picker-grid';
    practicePickerGrid.style.gridTemplateColumns =
      state.practiceCat === 'yoon' ? 'repeat(3, minmax(0, 1fr))' : 'repeat(5, minmax(0, 1fr))';

    practicePickerGrid.innerHTML = '';
    list.forEach((item) => {
      const btn = document.createElement('button');
      const key = `${item.id}-${state.practiceScript}`;
      const isActive = state.practiceItem.id === item.id;
      const isDone = (state.practicedCounts[key] || 0) > 0;
      btn.className = `picker-item${isActive ? ' active' : ''}${isDone ? ' practiced' : ''}`;
      btn.innerHTML = `
        <span class="picker-kana">${isKata ? item.k : item.h}</span>
        <span class="picker-romaji romaji-hideable">${item.r}</span>
      `;
      btn.addEventListener('click', () => {
        state.practiceItem = item;
        practiceCanvas.clear();
        renderPracticeView();
        speakKana(item.h);
      });
      practicePickerGrid.appendChild(btn);
    });
  }

  document.getElementById('practice-speak-btn').addEventListener('click', () => {
    speakKana(state.practiceItem.h);
  });

  practiceScriptBtn.addEventListener('click', () => {
    state.practiceScript = state.practiceScript === 'hiragana' ? 'katakana' : 'hiragana';
    practiceCanvas.clear();
    renderPracticeView();
  });

  practiceTraceBtn.addEventListener('click', () => {
    state.showTrace = !state.showTrace;
    renderPracticeView();
  });

  document.getElementById('canvas-undo-btn').addEventListener('click', () => practiceCanvas.undo());
  document.getElementById('canvas-clear-btn').addEventListener('click', () => practiceCanvas.clear());

  document.querySelectorAll('#brush-size-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#brush-size-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      practiceCanvas.setSize(Number(btn.dataset.size));
    });
  });

  document.querySelectorAll('#ink-color-dots .color-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('#ink-color-dots .color-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      practiceCanvas.setColor(dot.dataset.color);
    });
  });

  function stepPractice(delta) {
    const list = getCategoryList(state.practiceCat);
    const idx = list.findIndex((x) => x.id === state.practiceItem.id);
    const nextIdx = (idx + delta + list.length) % list.length;
    state.practiceItem = list[nextIdx];
    practiceCanvas.clear();
    renderPracticeView();
  }

  document.getElementById('practice-prev-btn').addEventListener('click', () => stepPractice(-1));
  document.getElementById('practice-next-btn').addEventListener('click', () => stepPractice(1));

  document.getElementById('practice-done-btn').addEventListener('click', () => {
    const key = `${state.practiceItem.id}-${state.practiceScript}`;
    state.practicedCounts[key] = (state.practicedCounts[key] || 0) + 1;
    savePracticedCounts();
    playSoftChime(660, 0.08);
    stepPractice(1);
  });

  document.querySelectorAll('#practice-cat-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.practiceCat = btn.dataset.cat;
      document.querySelectorAll('#practice-cat-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const list = getCategoryList(state.practiceCat);
      state.practiceItem = list[0];
      practiceCanvas.clear();
      renderPracticeView();
    });
  });

  // ==================== MODE 3: RANDOM BATCH QUIZ ====================
  const quizSetupView = document.getElementById('quiz-setup-view');
  const quizActiveView = document.getElementById('quiz-active-view');
  const quizSummaryView = document.getElementById('quiz-summary-view');
  const quizPoolInfo = document.getElementById('quiz-pool-info');

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getQuizPool() {
    const pool = [];
    if (state.quizCategories.has('seion')) pool.push(...seionList);
    if (state.quizCategories.has('dakuon')) pool.push(...dakuonList);
    if (state.quizCategories.has('yoon')) pool.push(...yoonList);
    return pool;
  }

  function updatePoolInfo() {
    const pool = getQuizPool();
    const total = pool.length;
    const targetCount = state.quizCount === 'all' ? total : Math.min(Number(state.quizCount), total);
    quizPoolInfo.textContent =
      total === 0
        ? '请至少选择一个假名范围'
        : `当前题库共 ${total} 个假名，将随机抽取 ${targetCount} 题`;
    document.getElementById('start-quiz-btn').disabled = total === 0;
  }

  document.querySelectorAll('#quiz-cat-checks input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) {
        state.quizCategories.add(cb.value);
      } else {
        state.quizCategories.delete(cb.value);
      }
      updatePoolInfo();
    });
  });

  document.querySelectorAll('#quiz-script-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.quizScript = btn.dataset.script;
      document.querySelectorAll('#quiz-script-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('#quiz-count-seg .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.quizCount = btn.dataset.count;
      document.querySelectorAll('#quiz-count-seg .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updatePoolInfo();
    });
  });

  document.querySelectorAll('#quiz-type-grid .type-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.quizType = card.dataset.qtype;
      document.querySelectorAll('#quiz-type-grid .type-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
    });
  });

  document.getElementById('quiz-autoplay-check').addEventListener('change', (e) => {
    state.quizAutoPlay = e.target.checked;
  });

  function buildQuestionFromItem(item, pool) {
    let script = state.quizScript;
    if (script === 'mixed') {
      script = Math.random() < 0.5 ? 'hiragana' : 'katakana';
    }
    const targetGlyph = script === 'katakana' ? item.k : item.h;
    const scriptLabel = script === 'katakana' ? '片假名' : '平假名';

    // Build 3 unique distractors (deduplicating romaji so e.g. じ and ぢ don't collide)
    const distractorCandidates = shuffleArray(pool.filter((x) => x.r !== item.r));
    const distractors = [];
    const seenRomaji = new Set([item.r]);
    for (const cand of distractorCandidates) {
      if (!seenRomaji.has(cand.r)) {
        seenRomaji.add(cand.r);
        distractors.push(cand);
        if (distractors.length === 3) break;
      }
    }

    const options = shuffleArray([
      { item, glyph: targetGlyph, romaji: item.r, isCorrect: true },
      ...distractors.map((d) => ({
        item: d,
        glyph: script === 'katakana' ? d.k : d.h,
        romaji: d.r,
        isCorrect: false,
      })),
    ]);

    return {
      item,
      script,
      scriptLabel,
      targetGlyph,
      options,
    };
  }

  function startBatchQuiz(customItems) {
    const pool = getQuizPool();
    const fallbackPool = pool.length ? pool : seionList;

    let selected;
    if (customItems && customItems.length) {
      selected = shuffleArray(customItems);
    } else {
      const shuffled = shuffleArray(fallbackPool);
      const count = state.quizCount === 'all' ? shuffled.length : Math.min(Number(state.quizCount), shuffled.length);
      selected = shuffled.slice(0, count);
    }

    state.quizQuestions = selected.map((item) => buildQuestionFromItem(item, allList));
    state.quizIndex = 0;
    state.quizResults = [];
    state.quizStartTime = Date.now();
    state.quizAnswered = false;

    quizSetupView.classList.add('hidden');
    quizSummaryView.classList.add('hidden');
    quizActiveView.classList.remove('hidden');

    renderCurrentQuizQuestion();
  }

  document.getElementById('start-quiz-btn').addEventListener('click', () => startBatchQuiz());

  document.getElementById('quiz-quit-btn').addEventListener('click', () => {
    quizActiveView.classList.add('hidden');
    quizSummaryView.classList.add('hidden');
    quizSetupView.classList.remove('hidden');
  });

  const quizChoiceStage = document.getElementById('quiz-choice-stage');
  const quizWriteStage = document.getElementById('quiz-write-stage');
  const quizStepText = document.getElementById('quiz-step-text');
  const quizScoreText = document.getElementById('quiz-score-text');
  const quizProgressFill = document.getElementById('quiz-progress-fill');

  function renderCurrentQuizQuestion() {
    const total = state.quizQuestions.length;
    const q = state.quizQuestions[state.quizIndex];
    const correctSoFar = state.quizResults.filter((r) => r.correct).length;

    quizStepText.textContent = `第 ${state.quizIndex + 1} / ${total} 题`;
    quizScoreText.textContent = `正确 ${correctSoFar}`;
    quizProgressFill.style.width = `${((state.quizIndex + 1) / total) * 100}%`;
    state.quizAnswered = false;

    if (state.quizType === 'dictation-write') {
      quizChoiceStage.classList.add('hidden');
      quizWriteStage.classList.remove('hidden');
      renderDictationQuestion(q);
    } else {
      quizWriteStage.classList.add('hidden');
      quizChoiceStage.classList.remove('hidden');
      renderChoiceQuestion(q);
    }

    if (state.quizAutoPlay || state.quizType === 'audio-to-kana') {
      speakKana(q.item.h);
    }
  }

  const quizPromptTag = document.getElementById('quiz-prompt-tag');
  const quizPromptBtn = document.getElementById('quiz-prompt-btn');
  const quizPromptText = document.getElementById('quiz-prompt-text');
  const quizOptionsGrid = document.getElementById('quiz-options-grid');
  const quizFeedbackBar = document.getElementById('quiz-feedback-bar');
  const quizFeedbackMsg = document.getElementById('quiz-feedback-msg');
  const quizNextBtn = document.getElementById('quiz-next-btn');

  function renderChoiceQuestion(q) {
    quizFeedbackBar.classList.add('hidden');
    quizPromptBtn.classList.remove('romaji-mode');

    if (state.quizType === 'kana-to-romaji') {
      quizPromptTag.textContent = `请选择该${q.scriptLabel}对应的读音`;
      quizPromptText.textContent = q.targetGlyph;
    } else if (state.quizType === 'romaji-to-kana') {
      quizPromptTag.textContent = `请选择读音对应的${q.scriptLabel}`;
      quizPromptText.textContent = q.item.r;
      quizPromptBtn.classList.add('romaji-mode');
    } else {
      quizPromptTag.textContent = `听音辨字 · 请选择听到的${q.scriptLabel}`;
      quizPromptText.textContent = '🔊';
    }

    quizOptionsGrid.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      const label = state.quizType === 'kana-to-romaji' ? opt.romaji : opt.glyph;
      btn.innerHTML = `<span class="opt-key">${idx + 1}</span><span>${label}</span>`;
      btn.addEventListener('click', () => handleChoiceSelect(btn, opt, q));
      quizOptionsGrid.appendChild(btn);
    });
  }

  function handleChoiceSelect(clickedBtn, opt, q) {
    if (state.quizAnswered) return;
    state.quizAnswered = true;

    const buttons = Array.from(quizOptionsGrid.querySelectorAll('.option-btn'));
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (q.options[i].isCorrect) {
        b.classList.add('correct');
      }
    });

    if (!opt.isCorrect) {
      clickedBtn.classList.add('wrong');
      playSoftChime(280, 0.12);
      quizFeedbackMsg.textContent = `✗ 答错了，正确答案是 ${q.targetGlyph} (${q.item.r})`;
    } else {
      playSoftChime(660, 0.08);
      quizFeedbackMsg.textContent = `✓ 回答正确！${q.targetGlyph} 读作 ${q.item.r}`;
    }

    speakKana(q.item.h);

    state.quizResults.push({
      question: q,
      correct: opt.isCorrect,
    });

    const correctSoFar = state.quizResults.filter((r) => r.correct).length;
    quizScoreText.textContent = `正确 ${correctSoFar}`;
    quizNextBtn.textContent = state.quizIndex + 1 >= state.quizQuestions.length ? '查看抽测报告 →' : '下一题 →';
    quizFeedbackBar.classList.remove('hidden');
  }

  quizPromptBtn.addEventListener('click', () => {
    const q = state.quizQuestions[state.quizIndex];
    if (q) speakKana(q.item.h);
  });

  document.getElementById('quiz-replay-btn').addEventListener('click', () => {
    const q = state.quizQuestions[state.quizIndex];
    if (q) speakKana(q.item.h);
  });

  quizNextBtn.addEventListener('click', advanceQuiz);

  function advanceQuiz() {
    if (state.quizIndex + 1 >= state.quizQuestions.length) {
      showQuizSummary();
    } else {
      state.quizIndex++;
      renderCurrentQuizQuestion();
    }
  }

  // Dictation Handwriting in Quiz
  const dictationScriptLabel = document.getElementById('dictation-script-label');
  const dictationRomaji = document.getElementById('dictation-romaji');
  const quizAnswerOverlay = document.getElementById('quiz-answer-overlay');
  const dictationRevealWrap = document.getElementById('dictation-reveal-wrap');
  const dictationJudgeWrap = document.getElementById('dictation-judge-wrap');
  const dictationAnswerText = document.getElementById('dictation-answer-text');
  const dictationAnswerPair = document.getElementById('dictation-answer-pair');

  function renderDictationQuestion(q) {
    requestAnimationFrame(() => quizCanvas.resize());
    quizCanvas.clear();
    dictationScriptLabel.textContent = q.scriptLabel;
    dictationRomaji.textContent = state.hideRomaji ? '（听音默写）' : q.item.r;
    quizAnswerOverlay.textContent = q.targetGlyph;
    const quizSize = quizCanvas.getSize();
    quizAnswerOverlay.style.fontSize = `${Math.round(quizSize * (q.targetGlyph.length > 1 ? 0.44 : 0.62))}px`;
    quizAnswerOverlay.classList.add('hidden');

    dictationAnswerText.textContent = q.targetGlyph;
    dictationAnswerPair.textContent =
      q.script === 'katakana' ? `(平假名 ${q.item.h})` : `(片假名 ${q.item.k})`;

    dictationRevealWrap.classList.remove('hidden');
    dictationJudgeWrap.classList.add('hidden');
  }

  document.getElementById('dictation-speak-btn').addEventListener('click', () => {
    const q = state.quizQuestions[state.quizIndex];
    if (q) speakKana(q.item.h);
  });

  document.getElementById('quiz-canvas-undo').addEventListener('click', () => quizCanvas.undo());
  document.getElementById('quiz-canvas-clear').addEventListener('click', () => quizCanvas.clear());

  document.getElementById('dictation-reveal-btn').addEventListener('click', () => {
    const q = state.quizQuestions[state.quizIndex];
    quizAnswerOverlay.classList.remove('hidden');
    dictationRevealWrap.classList.add('hidden');
    dictationJudgeWrap.classList.remove('hidden');
    if (q) speakKana(q.item.h);
  });

  function submitDictationJudge(isCorrect) {
    const q = state.quizQuestions[state.quizIndex];
    state.quizResults.push({
      question: q,
      correct: isCorrect,
    });
    if (isCorrect) {
      playSoftChime(660, 0.08);
    } else {
      playSoftChime(280, 0.12);
    }
    advanceQuiz();
  }

  document.getElementById('dictation-correct-btn').addEventListener('click', () => submitDictationJudge(true));
  document.getElementById('dictation-wrong-btn').addEventListener('click', () => submitDictationJudge(false));

  // Quiz Summary
  function showQuizSummary() {
    quizActiveView.classList.add('hidden');
    quizSummaryView.classList.remove('hidden');

    const total = state.quizResults.length;
    const correctCount = state.quizResults.filter((r) => r.correct).length;
    const wrongResults = state.quizResults.filter((r) => !r.correct);
    const accuracy = total ? Math.round((correctCount / total) * 100) : 0;
    const elapsedSec = Math.max(1, Math.round((Date.now() - state.quizStartTime) / 1000));

    document.getElementById('summary-accuracy').textContent = `${accuracy}%`;
    document.getElementById('summary-detail').textContent =
      `共抽取 ${total} 题，答对 ${correctCount} 题，错题 ${wrongResults.length} 题，用时 ${elapsedSec} 秒。`;

    const retryMistakesBtn = document.getElementById('retry-mistakes-btn');
    document.getElementById('mistake-count').textContent = wrongResults.length;
    retryMistakesBtn.classList.toggle('hidden', wrongResults.length === 0);

    const grid = document.getElementById('summary-batch-grid');
    grid.innerHTML = '';

    state.quizResults.forEach((res) => {
      const q = res.question;
      const card = document.createElement('div');
      card.className = `batch-result-card ${res.correct ? 'is-right' : 'is-wrong'}`;
      card.innerHTML = `
        <span class="batch-result-kana">${q.targetGlyph}</span>
        <span class="batch-result-romaji">${q.item.r}</span>
        <span class="batch-result-badge">${res.correct ? '✓ 正确' : '✗ 需巩固'}</span>
        <button class="kana-write-jump" style="opacity:1" title="去手写练习 ${q.targetGlyph}">✎</button>
      `;
      card.addEventListener('click', (e) => {
        if (e.target.closest('.kana-write-jump')) {
          e.stopPropagation();
          state.practiceScript = q.script;
          jumpToPractice(q.item, q.item.category);
          return;
        }
        speakKana(q.item.h);
      });
      grid.appendChild(card);
    });
  }

  document.getElementById('retry-mistakes-btn').addEventListener('click', () => {
    const wrongItems = state.quizResults.filter((r) => !r.correct).map((r) => r.question.item);
    if (wrongItems.length) {
      startBatchQuiz(wrongItems);
    }
  });

  document.getElementById('retry-new-batch-btn').addEventListener('click', () => {
    startBatchQuiz();
  });

  document.getElementById('back-to-setup-btn').addEventListener('click', () => {
    quizSummaryView.classList.add('hidden');
    quizSetupView.classList.remove('hidden');
  });

  // ==================== KEYBOARD SHORTCUTS ====================
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'r' || e.key === 'R') {
      state.hideRomaji = !state.hideRomaji;
      updateRomajiToggleUI();
      if (state.mode === 'quiz' && !quizActiveView.classList.contains('hidden')) {
        const q = state.quizQuestions[state.quizIndex];
        if (q && state.quizType === 'dictation-write') {
          dictationRomaji.textContent = state.hideRomaji ? '（听音默写）' : q.item.r;
        }
      }
      return;
    }

    if (state.mode === 'practice') {
      if (e.code === 'Space') {
        e.preventDefault();
        speakKana(state.practiceItem.h);
      } else if (e.key === 'c' || e.key === 'C') {
        practiceCanvas.clear();
      } else if (e.key === 'z' || e.key === 'Z') {
        practiceCanvas.undo();
      } else if (e.key === 'ArrowLeft') {
        stepPractice(-1);
      } else if (e.key === 'ArrowRight') {
        stepPractice(1);
      }
    } else if (state.mode === 'quiz' && !quizActiveView.classList.contains('hidden')) {
      if (state.quizType !== 'dictation-write') {
        if (['1', '2', '3', '4'].includes(e.key) && !state.quizAnswered) {
          const idx = Number(e.key) - 1;
          const btn = quizOptionsGrid.querySelectorAll('.option-btn')[idx];
          if (btn) btn.click();
        } else if (e.key === 'Enter' && state.quizAnswered) {
          advanceQuiz();
        }
      }
    }
  });

  // ==================== INITIALIZE ====================
  updateRomajiToggleUI();
  renderChart();
  renderPracticeView();
  updatePoolInfo();
})();
