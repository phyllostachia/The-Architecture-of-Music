(function () {
  // --- 组件 1：四属性操纵台 ---
  const pitchEl = document.getElementById('attr-pitch');
  const durEl = document.getElementById('attr-dur');
  const velEl = document.getElementById('attr-vel');
  const waveEl = document.getElementById('attr-wave');
  const pitchVal = document.getElementById('attr-pitch-val');
  const durVal = document.getElementById('attr-dur-val');
  const velVal = document.getElementById('attr-vel-val');
  const noteBox = document.getElementById('attr-note-box');
  const wavePath = document.getElementById('attr-wave-path');
  const playBtn = document.getElementById('attr-play-btn');

  function updateAttrDiagram() {
    const midi = Number(pitchEl.value);
    const dur = Number(durEl.value) / 100;
    const vel = Number(velEl.value) / 100;
    const wave = waveEl.value;
    const freq = MusicEngine.midiToFreq(midi);

    pitchVal.textContent = `${MusicEngine.midiToName(midi)} (${freq.toFixed(1)} Hz)`;
    durVal.textContent = `${dur.toFixed(2)} s`;
    velVal.textContent = `${Math.round(vel * 100)}%`;

    // 映射矩形框：音高->y，时值->width，强度->height
    const normPitch = (midi - 48) / (76 - 48); // 0..1
    const boxH = 16 + vel * 34;
    const centerY = 112 - normPitch * 76;
    const boxW = 50 + (dur / 1.4) * 510;
    noteBox.setAttribute('y', (centerY - boxH / 2).toFixed(1));
    noteBox.setAttribute('height', boxH.toFixed(1));
    noteBox.setAttribute('width', boxW.toFixed(1));

    // 绘制内部示意波形
    const startX = 68;
    const endX = 64 + boxW - 4;
    const amp = boxH * 0.38;
    const cycles = 3 + normPitch * 7;
    let d = `M ${startX} ${centerY.toFixed(1)}`;
    const steps = 90;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = startX + t * (endX - startX);
      const env = Math.pow(1 - t * 0.65, wave === 'piano' ? 1.4 : 0.4);
      const phase = t * cycles * Math.PI * 2;
      let sample = Math.sin(phase);
      if (wave === 'triangle') {
        sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
      } else if (wave === 'sawtooth') {
        sample = 2 * (t * cycles - Math.floor(0.5 + t * cycles));
      } else if (wave === 'piano') {
        sample = 0.7 * Math.sin(phase) + 0.3 * Math.sin(phase * 2) + 0.12 * Math.sin(phase * 3);
      }
      const y = centerY - sample * amp * env;
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    wavePath.setAttribute('d', d);
  }

  [pitchEl, durEl, velEl, waveEl].forEach((el) => el.addEventListener('input', updateAttrDiagram));
  updateAttrDiagram();

  playBtn.addEventListener('click', () => {
    MusicEngine.playTone({
      midi: Number(pitchEl.value),
      duration: Number(durEl.value) / 100,
      gain: 0.05 + (Number(velEl.value) / 100) * 0.28,
      wave: waveEl.value,
    });
  });

  // --- 组件 2：预期对比试听 ---
  const descEl = document.getElementById('exp-desc');
  function playSeq(notes, text) {
    descEl.textContent = text;
    const ctx = MusicEngine.ensureContext();
    let t = ctx.currentTime + 0.04;
    notes.forEach((n) => {
      if (n.midi) {
        MusicEngine.playTone({
          midi: n.midi,
          duration: n.dur * 0.85,
          gain: n.gain || 0.22,
          when: t,
          wave: 'piano',
        });
      }
      t += n.dur;
    });
  }

  document.getElementById('exp-btn-random').addEventListener('click', () => {
    playSeq(
      [
        { midi: 61, dur: 0.19, gain: 0.14 },
        { midi: 70, dur: 0.41, gain: 0.28 },
        { midi: 56, dur: 0.13, gain: 0.18 },
        { midi: 67, dur: 0.33, gain: 0.12 },
        { midi: 59, dur: 0.27, gain: 0.29 },
        { midi: 74, dur: 0.16, gain: 0.2 },
        { midi: 53, dur: 0.39, gain: 0.16 },
        { midi: 66, dur: 0.21, gain: 0.26 },
        { midi: 62, dur: 0.44, gain: 0.15 },
        { midi: 71, dur: 0.15, gain: 0.24 },
        { midi: 57, dur: 0.31, gain: 0.19 },
        { midi: 68, dur: 0.28, gain: 0.21 },
      ],
      '① 完全随机：音高、时值与力度都没有重复的规律，听众很难建立预期，听起来只是一串互不关联的声音。',
    );
  });

  document.getElementById('exp-btn-rigid').addEventListener('click', () => {
    const unit = [
      { midi: 60, dur: 0.24, gain: 0.22 },
      { midi: 62, dur: 0.24, gain: 0.22 },
      { midi: 64, dur: 0.48, gain: 0.22 },
    ];
    playSeq(
      [...unit, ...unit, ...unit, ...unit],
      '② 原样重复：C–D–E 短句原封不动地重复四次。前两次确立了规律，后面继续原样重复就显得单调停滞。',
    );
  });

  document.getElementById('exp-btn-musical').addEventListener('click', () => {
    playSeq(
      [
        // A：陈述
        { midi: 60, dur: 0.22, gain: 0.19 },
        { midi: 62, dur: 0.22, gain: 0.21 },
        { midi: 64, dur: 0.46, gain: 0.25 },
        // A'：确认并轻微抬升
        { midi: 62, dur: 0.22, gain: 0.2 },
        { midi: 64, dur: 0.22, gain: 0.23 },
        { midi: 67, dur: 0.46, gain: 0.27 },
        // B：打破停顿预期，连续推进至顶点并回落解决
        { midi: 65, dur: 0.2, gain: 0.22 },
        { midi: 67, dur: 0.2, gain: 0.25 },
        { midi: 69, dur: 0.2, gain: 0.28 },
        { midi: 72, dur: 0.36, gain: 0.32 },
        { midi: 71, dur: 0.22, gain: 0.22 },
        { midi: 72, dur: 0.65, gain: 0.28 },
      ],
      '③ 重复与变化推进：前两小句保持相同的“短—短—长”节奏并把音高移高一级，建立起清晰预期；第三小句不再停顿，连贯上行推到高音 C5 收束。',
    );
  });

  // --- 组件 3：单音 16 步编排器 ---
  const gridEl = document.getElementById('onenote-grid');
  const presetSteps = [3, 0, 1, 2, 0, 2, 0, 1, 3, 1, 2, 1, 3, 0, 0, 0];
  let steps = [...presetSteps]; // 0=休止, 1=轻, 2=中, 3=重

  function renderGrid() {
    gridEl.innerHTML = '';
    steps.forEach((lvl, idx) => {
      const cell = document.createElement('div');
      cell.className =
        'step-cell' + (idx % 4 === 0 ? ' beat-head' : '') + (lvl === 3 ? ' accent' : '');
      const bar = document.createElement('div');
      bar.className = 'vel-bar';
      bar.style.height = lvl === 0 ? '0%' : lvl === 1 ? '32%' : lvl === 2 ? '62%' : '92%';
      const label = document.createElement('span');
      label.textContent = idx + 1;
      cell.appendChild(bar);
      cell.appendChild(label);
      cell.addEventListener('click', () => {
        steps[idx] = (steps[idx] + 1) % 4;
        renderGrid();
        if (steps[idx] > 0 && !loop.isRunning()) {
          const gains = [0, 0.09, 0.19, 0.31];
          MusicEngine.playTone({
            midi: 60,
            duration: 0.16,
            gain: gains[steps[idx]],
            wave: 'piano',
          });
        }
      });
      gridEl.appendChild(cell);
    });
  }
  renderGrid();

  const bpmEl = document.getElementById('onenote-bpm');
  const bpmVal = document.getElementById('onenote-bpm-val');
  const gateEl = document.getElementById('onenote-gate');
  const gateVal = document.getElementById('onenote-gate-val');
  bpmEl.addEventListener('input', () => (bpmVal.textContent = `${bpmEl.value} BPM`));
  gateEl.addEventListener('input', () => (gateVal.textContent = `${gateEl.value}%`));

  const playLoopBtn = document.getElementById('onenote-play');
  const loop = MusicEngine.createScheduler({
    totalSteps: 16,
    getStepDur: () => 60 / Number(bpmEl.value) / 4,
    onStep(step, when, duration, scheduleUI) {
      scheduleUI(when, () => {
        gridEl
          .querySelectorAll('.step-cell')
          .forEach((cell, i) => cell.classList.toggle('playing', i === step));
      });
      const gain = [0, 0.08, 0.18, 0.32][steps[step]];
      if (gain)
        MusicEngine.playTone({
          midi: 60,
          when,
          gain,
          duration: (duration * Number(gateEl.value)) / 100,
          release: 0.08,
          wave: 'piano',
        });
    },
    onStop() {
      playLoopBtn.textContent = '▶ 播放循环';
      gridEl.querySelectorAll('.step-cell').forEach((c) => c.classList.remove('playing'));
    },
  });
  MusicLabs.bindLoop(playLoopBtn, loop);

  document.getElementById('onenote-preset').addEventListener('click', () => {
    steps = [...presetSteps];
    renderGrid();
  });

  document.getElementById('onenote-clear').addEventListener('click', () => {
    steps = new Array(16).fill(0);
    renderGrid();
  });
})();
