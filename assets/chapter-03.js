(function () {
  const g = document.getElementById('svg-16th-row');
  const beatStarts = [14, 178.5, 343, 507.5];
  const subLabels = ['1', 'e', '&', 'a'];
  beatStarts.forEach((bx, bIdx) => {
    for (let s = 0; s < 4; s++) {
      const x = bx + s * 39.8;
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', x);
      r.setAttribute('y', 0);
      r.setAttribute('width', 37.8);
      r.setAttribute('height', 22);
      r.setAttribute('rx', 1.5);
      r.setAttribute('fill', 'var(--voice-4)');
      r.setAttribute('opacity', s === 0 ? '0.35' : '0.16');
      r.setAttribute('stroke', 'var(--voice-4)');
      g.appendChild(r);

      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', x + 18.9);
      t.setAttribute('y', 14.5);
      t.setAttribute('font-size', '9');
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('class', 'mono-text');
      t.textContent = s === 0 ? bIdx + 1 : subLabels[s];
      g.appendChild(t);
    }
  });
})();
(function () {
  // --- 组件 1：交互式多拍号节拍器 ---
  const toggleBtn = document.getElementById('metro-toggle');
  const bpmInput = document.getElementById('metro-bpm');
  const bpmVal = document.getElementById('metro-bpm-val');
  const subCheck = document.getElementById('metro-sub');
  const ledsBox = document.getElementById('metro-leds');
  const meterBtns = document.querySelectorAll('[data-meter]');

  let meter = '4/4';
  function getMeterConfig() {
    if (meter === '3/4')
      return {
        totalSteps: 6,
        subPerBeat: 2,
        accents: [2, 0, 1, 0, 1, 0],
        labels: ['1', '&', '2', '&', '3', '&'],
      };
    if (meter === '6/8')
      return {
        totalSteps: 6,
        subPerBeat: 3,
        accents: [2, 0, 0, 1, 0, 0],
        labels: ['1', '2', '3', '4', '5', '6'],
      };
    return {
      totalSteps: 8,
      subPerBeat: 2,
      accents: [2, 0, 1, 0, 1.5, 0, 1, 0],
      labels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    };
  }

  function renderLeds() {
    const cfg = getMeterConfig();
    ledsBox.innerHTML = '';
    cfg.labels.forEach((lbl, i) => {
      const d = document.createElement('div');
      d.className = 'step-cell' + (cfg.accents[i] >= 1 ? ' beat-head' : '');
      d.style.flex = '1';
      d.style.height = '38px';
      d.style.justifyContent = 'center';
      d.textContent = lbl;
      ledsBox.appendChild(d);
    });
  }
  renderLeds();

  bpmInput.addEventListener('input', () => {
    bpmVal.textContent = `${bpmInput.value} BPM`;
  });

  meterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      meterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      meter = btn.dataset.meter;
      metro.resetStep();
      renderLeds();
    });
  });

  const metro = MusicEngine.createScheduler({
    getTotalSteps: () => getMeterConfig().totalSteps,
    // 6/8 的一拍是附点四分音符。
    getStepDur: () => 60 / Number(bpmInput.value) / getMeterConfig().subPerBeat,
    onStep(stepIdx, when, duration, scheduleUI) {
      const acc = getMeterConfig().accents[stepIdx];
      scheduleUI(when, () => {
        const cells = ledsBox.querySelectorAll('.step-cell');
        cells.forEach((c, i) => {
          const on = i === stepIdx;
          c.classList.toggle('playing', on);
          c.style.backgroundColor = on ? (acc === 2 ? 'var(--voice-2)' : 'var(--accent-soft)') : '';
          c.style.color = on && acc === 2 ? '#fff' : '';
        });
      });
      if (acc >= 1) MusicEngine.playClick(acc === 2, when);
      else if (subCheck.checked)
        MusicEngine.playTone({
          when,
          freq: 520,
          duration: 0.025,
          gain: 0.06,
          wave: 'sine',
          attack: 0.003,
          release: 0.02,
        });
    },
    onStop() {
      toggleBtn.textContent = '▶ 启动节拍器';
      ledsBox.querySelectorAll('.step-cell').forEach((c) => {
        c.classList.remove('playing');
        c.style.backgroundColor = '';
        c.style.color = '';
      });
    },
  });
  MusicLabs.bindLoop(toggleBtn, metro, '■ 停止节拍器');

  // --- 组件 2：五线谱与卷帘窗对照谱例试听 ---
  document.getElementById('score-play-btn').addEventListener('click', () => {
    const ctx = MusicEngine.ensureContext();
    const beat = 60 / 104; // 104 BPM
    const t0 = ctx.currentTime + 0.04;
    // 轻声拍点参照
    for (let b = 0; b < 8; b++) {
      MusicEngine.playClick(b % 4 === 0, t0 + b * beat);
    }
    // 谱例音符: Bar1 C4(1.5), D4(0.5), E4(0.5), G4(0.5), E4(1.0) | Bar2 A4(2.0), Rest(1.0), G4(1.0)
    const melody = [
      { midi: 60, start: 0.0, dur: 1.42, gain: 0.26 },
      { midi: 62, start: 1.5, dur: 0.45, gain: 0.21 },
      { midi: 64, start: 2.0, dur: 0.45, gain: 0.23 },
      { midi: 67, start: 2.5, dur: 0.45, gain: 0.24 },
      { midi: 64, start: 3.0, dur: 0.9, gain: 0.22 },
      { midi: 69, start: 4.0, dur: 1.9, gain: 0.28 },
      // 第 6.0 ~ 7.0 拍为四分休止符留白
      { midi: 67, start: 7.0, dur: 0.92, gain: 0.23 },
    ];
    melody.forEach((n) => {
      MusicEngine.playTone({
        midi: n.midi,
        when: t0 + n.start * beat,
        duration: n.dur * beat,
        gain: n.gain,
        wave: 'piano',
      });
    });
  });

  // --- 组件 3：键盘基础节奏词汇示范 ---
  const tipEl = document.getElementById('rhythm-tip');
  document.querySelectorAll('[data-rhythm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.rhythm;
      const ctx = MusicEngine.ensureContext();
      const beat = 60 / 92; // 92 BPM 示范四拍
      const t0 = ctx.currentTime + 0.05;

      // 左手低音 C3 每拍稳稳弹一次
      for (let b = 0; b < 4; b++) {
        MusicEngine.playTone({
          midi: 48,
          when: t0 + b * beat,
          duration: beat * 0.75,
          gain: 0.2,
          wave: 'piano',
        });
      }

      const rightPitches = [60, 62, 64, 67];
      if (type === 'eighths') {
        tipEl.textContent = '① 均匀八分音符：每拍均匀分成两份 (1 & 2 &)，正拍与反拍时值完全相等。';
        for (let b = 0; b < 4; b++) {
          MusicEngine.playTone({
            midi: rightPitches[b],
            when: t0 + b * beat,
            duration: beat * 0.42,
            gain: 0.23,
            wave: 'piano',
          });
          MusicEngine.playTone({
            midi: 67,
            when: t0 + (b + 0.5) * beat,
            duration: beat * 0.42,
            gain: 0.17,
            wave: 'piano',
          });
        }
      } else if (type === 'dotted') {
        tipEl.textContent =
          '② 附点助跑 (3:1 比例)：第一个音占 3/4 拍，最后一个十六分音符在拍尾落下，顺势带入下一拍。';
        for (let b = 0; b < 4; b++) {
          MusicEngine.playTone({
            midi: rightPitches[b],
            when: t0 + b * beat,
            duration: beat * 0.68,
            gain: 0.25,
            wave: 'piano',
          });
          MusicEngine.playTone({
            midi: 67,
            when: t0 + (b + 0.75) * beat,
            duration: beat * 0.2,
            gain: 0.18,
            wave: 'piano',
          });
        }
      } else if (type === 'syncop') {
        tipEl.textContent =
          '③ 拍内切分 (1:2:1 比例)：短–长–短结构，中间的八分音符落在第二个十六分音符位置并跨越反拍，节奏感更明显。';
        for (let b = 0; b < 4; b++) {
          MusicEngine.playTone({
            midi: 60,
            when: t0 + b * beat,
            duration: beat * 0.2,
            gain: 0.2,
            wave: 'piano',
          });
          MusicEngine.playTone({
            midi: rightPitches[b],
            when: t0 + (b + 0.25) * beat,
            duration: beat * 0.45,
            gain: 0.26,
            wave: 'piano',
          });
          MusicEngine.playTone({
            midi: 67,
            when: t0 + (b + 0.75) * beat,
            duration: beat * 0.2,
            gain: 0.18,
            wave: 'piano',
          });
        }
      } else if (type === 'triplet') {
        tipEl.textContent =
          '④ 滚动三连音：一拍内均匀弹出三颗音，打破方正的二等分，带来圆润连续的推进感。';
        for (let b = 0; b < 4; b++) {
          [60, 64, 67].forEach((m, idx) => {
            MusicEngine.playTone({
              midi: m,
              when: t0 + (b + idx / 3) * beat,
              duration: (beat / 3) * 0.82,
              gain: idx === 0 ? 0.25 : 0.18,
              wave: 'piano',
            });
          });
        }
      }
    });
  });
})();
