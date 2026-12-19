(function () {
  // =========================================================
  // 实验台 1：正拍、反拍、提前抢拍与延迟落拍对照台 (32 步 = 2 小节 16分)
  // =========================================================
  (function () {
    const playBtn = document.getElementById('sync-play');
    const prBox = document.getElementById('sync-pr');
    const descEl = document.getElementById('sync-desc');
    const modeBtns = document.querySelectorAll('#sync-modes button');

    let mode = 'push';

    // 2 小节共 16 个八分音符格显示在卷帘窗预览中 (每格 = 半拍)
    const MODES = {
      onbeat: {
        desc: '① 正拍对齐：和弦与旋律全部稳稳落在 1.1 和 2.1 的正拍起点，踏实端正，像立正敬礼。',
        // 每个数组为 16 个八分格 (0..7 Bar1 Fmaj7, 8..15 Bar2 G6)
        mel: [72, 0, 69, 0, 67, 0, 0, 0, 71, 0, 67, 0, 64, 0, 0, 0],
        chd: [1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0], // 1=Fmaj7, 2=G6
        bas: [41, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 43, 0, 0, 0],
      },
      offbeat: {
        desc: '② 反拍托举：低音稳坐正拍，和弦故意跳到 1&、2&、3&、4& 反拍上轻巧踢击，音乐立刻上下弹跳起来。',
        mel: [0, 72, 0, 69, 0, 67, 0, 0, 0, 71, 0, 67, 0, 64, 0, 0],
        chd: [0, 1, 0, 1, 0, 1, 0, 1, 0, 2, 0, 2, 0, 2, 0, 2],
        bas: [41, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 43, 0, 0, 0],
      },
      push: {
        desc: '③ 提前抢拍：注意第 1 小节末尾第 8 格（4&）和弦就已经换成了 G6 并直接跨进第 2 小节——瞬间多出一股向前扑的冲劲。',
        mel: [72, 0, 0, 69, 67, 0, 0, 71, 0, 0, 67, 0, 64, 0, 0, 0],
        chd: [1, 0, 0, 1, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0],
        bas: [41, 0, 0, 41, 0, 0, 0, 43, 0, 0, 43, 0, 0, 0, 0, 0],
      },
      delay: {
        desc: '④ 延迟落拍：第 1、2 小节的第一拍全部故意留空，让和弦与高音晚半拍才叹息般落下，充满犹疑和呼吸感。',
        mel: [0, 72, 0, 69, 67, 0, 0, 0, 0, 71, 0, 67, 64, 0, 0, 0],
        chd: [0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        bas: [41, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 43, 0, 0, 0],
      },
    };

    const CHORDS = {
      1: [53, 57, 60, 64], // Fmaj7
      2: [55, 59, 62, 64], // G6
    };

    function renderPR() {
      const m = MODES[mode];
      prBox.innerHTML = '';
      const rows = [
        { name: '旋律', data: m.mel, cls: 'on-mel' },
        { name: '和弦', data: m.chd, cls: 'on-chd' },
        { name: '低音', data: m.bas, cls: 'on-bas' },
      ];
      rows.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'pr-row';
        const lbl = document.createElement('div');
        lbl.className = 'pr-lbl';
        lbl.textContent = r.name;
        row.appendChild(lbl);
        for (let i = 0; i < 16; i++) {
          const cell = document.createElement('div');
          cell.className = 'pr-cell' + (i === 8 ? ' bar-mid' : '') + (r.data[i] ? ` ${r.cls}` : '');
          cell.dataset.step = i;
          row.appendChild(cell);
        }
        prBox.appendChild(row);
      });
      descEl.textContent = m.desc;
    }
    renderPR();

    const sched = MusicEngine.createScheduler({
      totalSteps: 16, // 16 个八分音符 = 2 小节
      getStepDur: () => 60 / 100 / 2,
      onStep: (idx, when, dur, scheduleUI) => {
        const m = MODES[mode];
        // 轻声四分参照鼓点 (偶数格为正拍)
        if (idx % 2 === 0) {
          const beatInBar = (idx / 2) % 4;
          if (beatInBar === 0 || beatInBar === 2) MusicEngine.playKick({ when, gain: 0.28 });
          if (beatInBar === 1 || beatInBar === 3) MusicEngine.playSnare({ when, gain: 0.16 });
          MusicEngine.playHat({ when, gain: 0.06 });
        } else {
          MusicEngine.playHat({ when, gain: 0.035 });
        }

        if (m.bas[idx]) {
          MusicEngine.playBass({ midi: m.bas[idx], when, duration: dur * 1.8, gain: 0.2 });
        }
        if (m.chd[idx]) {
          const isOff = mode === 'offbeat';
          MusicEngine.playChord({
            midis: CHORDS[m.chd[idx]],
            when,
            duration: isOff ? dur * 0.65 : dur * 2.1,
            gain: 0.2,
            strum: 0.01,
          });
        }
        if (m.mel[idx]) {
          MusicEngine.playTone({
            midi: m.mel[idx],
            when,
            duration: dur * 1.5,
            gain: 0.22,
            wave: 'piano',
          });
        }

        scheduleUI(when, () => {
          prBox.querySelectorAll('.pr-cell').forEach((c) => {
            c.classList.toggle('now', Number(c.dataset.step) === idx);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 启动两小节循环';
        prBox.querySelectorAll('.pr-cell').forEach((c) => c.classList.remove('now'));
      },
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.sync;
        renderPR();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 图 6-2：死板 1+1 vs 跨小节流动一键对比
  // =========================================================
  (function () {
    function playTwoBar(flow) {
      MusicEngine.stopLoop();
      const ctx = MusicEngine.ensureContext();
      const beat = 60 / 104;
      const t0 = ctx.currentTime + 0.04;
      // 8 拍参照
      for (let i = 0; i < 8; i++) {
        MusicEngine.playClick(i % 4 === 0, t0 + i * beat);
        if (i === 0)
          MusicEngine.playBass({ midi: 45, when: t0 + i * beat, duration: beat * 3.5, gain: 0.17 });
        if (i === 4)
          MusicEngine.playBass({ midi: 41, when: t0 + i * beat, duration: beat * 3.5, gain: 0.17 });
      }
      const notes = flow
        ? [
            // 方案 B: 弱起 + 跨小节延留 + 问-答
            { m: 64, s: 0.0, d: 0.45, g: 0.2 },
            { m: 67, s: 0.5, d: 0.9, g: 0.24 },
            { m: 69, s: 1.5, d: 1.2, g: 0.25 },
            { m: 72, s: 3.5, d: 1.45, g: 0.29 }, // 跨过第 4.0 拍小节线！
            { m: 71, s: 5.25, d: 0.85, g: 0.23 },
            { m: 69, s: 6.25, d: 1.45, g: 0.24 },
          ]
        : [
            // 方案 A: 机械对称 1+1
            { m: 64, s: 0.0, d: 0.85, g: 0.22 },
            { m: 67, s: 1.0, d: 0.85, g: 0.22 },
            { m: 69, s: 2.0, d: 1.35, g: 0.24 },
            { m: 64, s: 4.0, d: 0.85, g: 0.22 },
            { m: 67, s: 5.0, d: 0.85, g: 0.22 },
            { m: 69, s: 6.0, d: 1.35, g: 0.24 },
          ];
      notes.forEach((n) => {
        MusicEngine.playTone({
          midi: n.m,
          when: t0 + n.s * beat,
          duration: n.d * beat,
          gain: n.g,
          wave: 'piano',
        });
      });
    }

    document.getElementById('bar-play-box').addEventListener('click', () => playTwoBar(false));
    document.getElementById('bar-play-flow').addEventListener('click', () => playTwoBar(true));
  })();

  // =========================================================
  // 实验台 2：Swing 比例与毫秒级微时值推拉台
  // =========================================================
  (function () {
    const playBtn = document.getElementById('swg-play');
    const btn16 = document.getElementById('swg-mode-16');
    const btn8 = document.getElementById('swg-mode-8');
    const pctEl = document.getElementById('swg-pct');
    const pctVal = document.getElementById('swg-pct-val');
    const msEl = document.getElementById('swg-ms');
    const msVal = document.getElementById('swg-ms-val');
    const bpmEl = document.getElementById('swg-bpm');
    const bpmVal = document.getElementById('swg-bpm-val');
    const resetBtn = document.getElementById('swg-reset');
    const svgEl = document.getElementById('swg-svg');

    let swgMode = '16'; // '16' | '8'
    let curPlayStep = -1;

    function drawRuler() {
      const pct = Number(pctEl.value) / 100;
      const ms = Number(msEl.value);
      const bpm = Number(bpmEl.value);

      const swgTag =
        pct <= 0.505
          ? '绝对平直'
          : pct < 0.57
            ? '微妙微摆'
            : pct < 0.63
              ? '典型弹性摇摆'
              : '三连音 Shuffle';
      pctVal.textContent = `${Math.round(pct * 100)}%（${swgTag}）`;
      const msTag = ms === 0 ? '严丝合缝对齐' : ms < 0 ? '往前抢推急迫' : '往后落袋松弛';
      msVal.textContent = `${ms > 0 ? '+' : ''}${ms} ms（${msTag}）`;
      bpmVal.textContent = `${bpm} BPM`;

      // 绘制 1 拍内四个 16 分音符的位置对比图 (x: 40..640 跨 1 拍)
      const x0 = 50,
        w = 580;
      const straight = [0, 0.25, 0.5, 0.75];
      let actual;
      if (swgMode === '16') {
        actual = [0, 0.5 * pct, 0.5, 0.5 + 0.5 * pct];
      } else {
        actual = [0, 0.5 * pct, pct, pct + 0.5 * (1 - pct)];
      }
      // 军鼓/和弦模拟在第 2 拍展示微时值偏移 (这里用中间标尺指示 ms 偏移方向)
      const msShiftPx = (ms / 30) * 32;

      let html = `
        <text x="50" y="16" font-size="10.5" class="muted-text">单拍内细分位置对比（虚线 = 平直网格；实心标 = 当前 Swing 位置）</text>
        <line x1="${x0}" y1="36" x2="${x0 + w}" y2="36" class="axis-line" />
      `;
      straight.forEach((p, idx) => {
        const sx = x0 + p * w;
        const ax = x0 + actual[idx] * w;
        const names = ['1', 'e', '&', 'a'];
        html += `<line x1="${sx}" y1="26" x2="${sx}" y2="46" stroke="var(--border-strong)" stroke-dasharray="2 2" />`;
        html += `<circle cx="${ax}" cy="36" r="${idx === 0 ? 6 : 4.5}" fill="${idx === 0 ? 'var(--voice-4)' : 'var(--voice-1)'}" />`;
        html += `<text x="${ax}" y="58" font-size="10" text-anchor="middle" class="mono-text">${names[idx]}</text>`;
      });
      // 底部微时值偏移指示条
      const midX = 340;
      html += `
        <text x="50" y="79" font-size="10.5" class="muted-text">军鼓 / 和弦微时值偏移：</text>
        <line x1="${midX - 50}" y1="76" x2="${midX + 50}" y2="76" class="grid-line" />
        <line x1="${midX}" y1="68" x2="${midX}" y2="84" stroke="var(--border-strong)" stroke-width="1.5" />
        <rect x="${(midX + msShiftPx - 6).toFixed(1)}" y="70" width="12" height="12" rx="2" fill="var(--voice-2)" />
        <text x="${midX + 66}" y="79" font-size="10" class="mono-text">${ms > 0 ? '+' : ''}${ms} ms (${ms < 0 ? '抢拍' : ms > 0 ? '落袋' : '网格 0'})</text>
      `;
      svgEl.innerHTML = html;
    }
    drawRuler();

    [pctEl, msEl, bpmEl].forEach((el) => el.addEventListener('input', drawRuler));
    btn16.addEventListener('click', () => {
      swgMode = '16';
      btn16.classList.add('active');
      btn8.classList.remove('active');
      drawRuler();
    });
    btn8.addEventListener('click', () => {
      swgMode = '8';
      btn8.classList.add('active');
      btn16.classList.remove('active');
      drawRuler();
    });
    resetBtn.addEventListener('click', () => {
      pctEl.value = 50;
      msEl.value = 0;
      drawRuler();
    });

    const sched = MusicEngine.createScheduler({
      totalSteps: 16,
      getStepDur: (idx) => {
        const beatSec = 60 / Number(bpmEl.value);
        const pct = Number(pctEl.value) / 100;
        if (swgMode === '16') {
          const two16 = beatSec / 2;
          return idx % 2 === 0 ? two16 * pct : two16 * (1 - pct);
        } else {
          // 8 分 Swing：一拍中前两格占 pct，后两格占 1-pct
          const inBeat = idx % 4;
          return inBeat < 2 ? (beatSec * pct) / 2 : (beatSec * (1 - pct)) / 2;
        }
      },
      onStep: (idx, when, dur, scheduleUI) => {
        const ctx = MusicEngine.ensureContext();
        const offsetSec = Number(msEl.value) / 1000;
        const pocketTime = Math.max(ctx.currentTime + 0.005, when + offsetSec);

        // 锚定参照层：Kick + Bass + Hat 严格跟从 Swing 拍架，不受 pocketTime 延迟影响
        if (idx === 0 || idx === 6 || idx === 10) {
          MusicEngine.playKick({ when, gain: idx === 0 ? 0.38 : 0.3 });
        }
        if (idx === 0 || idx === 3 || idx === 6 || idx === 10 || idx === 14) {
          const bassNotes = { 0: 45, 3: 45, 6: 48, 10: 43, 14: 45 };
          MusicEngine.playBass({ midi: bassNotes[idx], when, duration: dur * 1.4, gain: 0.21 });
        }
        // 踩镲：16分Swing时走16分，8分Swing时走8分叮叮镲口感
        if (swgMode === '16' || idx % 2 === 0) {
          const isHead = idx % 4 === 0;
          MusicEngine.playHat({ when, gain: isHead ? 0.095 : idx % 2 === 0 ? 0.065 : 0.042 });
        }

        // 偏移层（Pocket）：军鼓 + 电钢和弦接受毫秒推拉
        if (idx === 4 || idx === 12) {
          MusicEngine.playSnare({ when: pocketTime, gain: 0.24 });
        }
        if (idx === 0 || idx === 6 || idx === 12) {
          const ch = idx === 6 ? [57, 60, 64, 67] : [55, 59, 62, 64];
          MusicEngine.playChord({
            midis: idx === 0 ? [57, 60, 64, 67] : ch,
            when: idx === 0 ? when : pocketTime,
            duration: dur * 2.1,
            gain: 0.19,
            strum: 0.012,
          });
        }
        curPlayStep = idx;
      },
      onStop: () => {
        playBtn.textContent = '▶ 启动律动循环';
        curPlayStep = -1;
      },
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 实验台 3：力度、幽灵音、音长切口与滚奏实验台
  // =========================================================
  (function () {
    const playBtn = document.getElementById('art-play');
    const btnRobot = document.getElementById('art-preset-robot');
    const btnHuman = document.getElementById('art-preset-human');
    const dynChk = document.getElementById('art-dyn');
    const gateEl = document.getElementById('art-gate');
    const gateVal = document.getElementById('art-gate-val');
    const strumEl = document.getElementById('art-strum');
    const strumVal = document.getElementById('art-strum-val');

    function sync() {
      gateVal.textContent = `${gateEl.value}%`;
      strumVal.textContent = `${strumEl.value} ms`;
    }
    sync();
    gateEl.addEventListener('input', sync);
    strumEl.addEventListener('input', sync);

    btnRobot.addEventListener('click', () => {
      btnRobot.classList.add('active');
      btnHuman.classList.remove('active');
      dynChk.checked = false;
      gateEl.value = 96;
      strumEl.value = 0;
      sync();
    });
    btnHuman.addEventListener('click', () => {
      btnHuman.classList.add('active');
      btnRobot.classList.remove('active');
      dynChk.checked = true;
      gateEl.value = 46;
      strumEl.value = 16;
      sync();
    });

    const sched = MusicEngine.createScheduler({
      totalSteps: 16,
      getStepDur: () => 60 / 100 / 4,
      onStep: (idx, when, dur) => {
        const useDyn = dynChk.checked;
        const gate = Number(gateEl.value) / 100;
        const strum = Number(strumEl.value) / 1000;

        if (idx === 0 || idx === 6 || idx === 10) {
          MusicEngine.playKick({ when, gain: 0.36 });
        }
        // 军鼓：4, 12 主击；3, 7, 11, 15 幽灵音
        if (idx === 4 || idx === 12) {
          MusicEngine.playSnare({ when, gain: 0.23 });
        } else if (useDyn && (idx === 3 || idx === 7 || idx === 11 || idx === 15)) {
          MusicEngine.playSnare({ when, ghost: true, gain: 0.065 });
        }

        // 踩镲：16 步全铺，比较平坦力度 vs 强弱起伏
        if (idx % 2 === 0 || useDyn) {
          const hatG = useDyn ? (idx % 4 === 0 ? 0.095 : idx % 2 === 0 ? 0.06 : 0.032) : 0.085;
          MusicEngine.playHat({ when, gain: hatG, open: idx === 14 && useDyn });
        }

        // 电钢和弦与贝斯：完全同一批位置，只变力度、Gate 和 Strum
        const chordSteps = {
          0: [57, 60, 64, 67],
          3: [57, 60, 64, 67],
          6: [53, 57, 60, 64],
          10: [55, 59, 62, 64],
          14: [55, 59, 62, 67],
        };
        if (chordSteps[idx]) {
          const chGain = useDyn ? (idx === 0 || idx === 6 ? 0.22 : 0.14) : 0.2;
          MusicEngine.playChord({
            midis: chordSteps[idx],
            when,
            duration: dur * (idx === 6 ? 2.2 : 1.5) * gate,
            gain: chGain,
            strum,
          });
          MusicEngine.playBass({
            midi: idx < 6 ? 45 : idx < 10 ? 41 : 43,
            when,
            duration: dur * 1.4 * gate,
            gain: useDyn ? (idx === 0 ? 0.23 : 0.17) : 0.21,
          });
        }
      },
      onStop: () => {
        playBtn.textContent = '▶ 启动同一段律动';
      },
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 实验台 4：同一组音符的四种律动实验室 (固定 100 BPM)
  // =========================================================
  (function () {
    const playBtn = document.getElementById('fg-play');
    const matrixEl = document.getElementById('fg-matrix');
    const readoutEl = document.getElementById('fg-readout');
    const modeBtns = document.querySelectorAll('#fg-modes button');

    let curFG = 'drive';

    // 统一音高库：上声部动机 (A4-C5-D5-E5-G5) + 和声 Am7 / Fmaj7 + 低音 A2 / F2
    const FG = {
      drive: {
        desc: 'A · 直线疾走：平直 50% 网格，八分均匀贝斯推进，第 4 拍末尾提前半拍抢进，带来日系流行摇滚的爽朗冲劲。',
        swing: 0.5,
        delayMs: 0,
        strum: 0,
        gate: 0.72,
        // 16 步: 0..7 偏 Am7, 8..15 偏 Fmaj7 (提前到第 7 步也可用)
        mel: [69, 0, 72, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0],
        chd: [1, 0, 0, 0, 1, 0, 2, 0, 0, 0, 2, 0, 2, 0, 1, 0], // 1=Am7, 2=Fmaj7
        bas: [45, 0, 45, 0, 45, 0, 41, 0, 41, 0, 41, 0, 41, 0, 45, 0],
        kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        snr: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      },
      funk: {
        desc: 'B · 切分放克：大幅砍短音长（Gate 34%），刻意让开第 1 拍和弦而重咬反拍与 16 分切分，加上军鼓幽灵音后立刻弹性十足。',
        swing: 0.53,
        delayMs: 2,
        strum: 0.004,
        gate: 0.34,
        mel: [0, 0, 72, 74, 0, 76, 0, 0, 0, 79, 0, 76, 0, 74, 72, 0],
        chd: [0, 0, 1, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 2, 0],
        bas: [45, 0, 0, 45, 0, 0, 45, 0, 41, 0, 0, 41, 0, 43, 0, 0],
        kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0],
        snr: [0, 0, 0, 2, 1, 0, 0, 2, 0, 0, 0, 2, 1, 0, 0, 2], // 2=ghost
        hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      },
      neosoul: {
        desc: 'C · 微醺摇摆：开启 59% 的 16 分 Swing，和弦滚奏 22ms 并整体延迟 +14ms 落入拍袋，音符拖得饱满连绵。',
        swing: 0.59,
        delayMs: 14,
        strum: 0.022,
        gate: 0.92,
        mel: [69, 0, 0, 72, 0, 74, 76, 0, 0, 79, 0, 0, 76, 0, 74, 72],
        chd: [1, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0, 2, 0],
        bas: [45, 0, 0, 0, 0, 45, 0, 0, 41, 0, 0, 0, 0, 0, 43, 0],
        kick: [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
        snr: [0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 2],
        hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
      },
      sparse: {
        desc: 'D · 呼吸留白：抽空一半以上格位，军鼓改成半速只落第 3 拍（第 9 格），用大片静止空气把少数几颗长音捧成聚光灯。',
        swing: 0.5,
        delayMs: 6,
        strum: 0.015,
        gate: 0.96,
        mel: [0, 0, 69, 0, 0, 0, 72, 0, 76, 0, 0, 0, 0, 0, 74, 0],
        chd: [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
        bas: [45, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0],
        kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
        snr: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        hat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
    };

    const CHORD_VOICING = {
      1: [57, 60, 64, 67], // Am7
      2: [53, 57, 60, 64], // Fmaj7
    };

    function renderMatrix() {
      const g = FG[curFG];
      matrixEl.innerHTML = '';
      // 表头行
      const blank = document.createElement('div');
      blank.className = 'gm-head';
      blank.textContent = '声部/格';
      matrixEl.appendChild(blank);
      for (let i = 0; i < 16; i++) {
        const h = document.createElement('div');
        h.className = 'gm-head' + (i % 4 === 0 ? ' beat' : '');
        h.textContent = i % 4 === 0 ? `B${i / 4 + 1}` : String(i + 1);
        matrixEl.appendChild(h);
      }

      const tracks = [
        { label: '高音动机', arr: g.mel, cls: 'on-mel' },
        { label: '电钢和弦', arr: g.chd, cls: 'on-chd' },
        { label: '贝斯低音', arr: g.bas, cls: 'on-bas' },
        { label: '鼓组骨架', arr: g.kick.map((k, i) => k || g.snr[i]), cls: 'on-drm' },
      ];
      tracks.forEach((tr) => {
        const lbl = document.createElement('div');
        lbl.className = 'pr-lbl';
        lbl.textContent = tr.label;
        matrixEl.appendChild(lbl);
        tr.arr.forEach((v, idx) => {
          const c = document.createElement('div');
          const isGhost = tr.label === '鼓组骨架' && !g.kick[idx] && g.snr[idx] === 2;
          c.className =
            'pr-cell' +
            (idx % 4 === 0 && idx > 0 ? ' bar-mid' : '') +
            (v ? ` ${tr.cls}` : '') +
            (isGhost ? ' ghost' : '');
          c.dataset.step = idx;
          matrixEl.appendChild(c);
        });
      });
      readoutEl.textContent = g.desc;
    }
    renderMatrix();

    const sched = MusicEngine.createScheduler({
      totalSteps: 16,
      getStepDur: (idx) => {
        const g = FG[curFG];
        const two16 = 60 / 100 / 2;
        return idx % 2 === 0 ? two16 * g.swing : two16 * (1 - g.swing);
      },
      onStep: (idx, when, dur, scheduleUI) => {
        const g = FG[curFG];
        const ctx = MusicEngine.ensureContext();
        const pocketT = Math.max(ctx.currentTime + 0.005, when + g.delayMs / 1000);

        if (g.kick[idx]) MusicEngine.playKick({ when, gain: 0.36 });
        if (g.snr[idx] === 1) MusicEngine.playSnare({ when: pocketT, gain: 0.22 });
        else if (g.snr[idx] === 2)
          MusicEngine.playSnare({ when: pocketT, ghost: true, gain: 0.065 });
        if (g.hat[idx]) {
          const isHead = idx % 4 === 0;
          MusicEngine.playHat({ when, gain: isHead ? 0.085 : idx % 2 === 0 ? 0.055 : 0.032 });
        }

        if (g.bas[idx]) {
          MusicEngine.playBass({
            midi: g.bas[idx],
            when,
            duration: dur * (curFG === 'sparse' ? 6.5 : curFG === 'funk' ? 1.1 : 1.7) * g.gate,
            gain: 0.22,
          });
        }
        if (g.chd[idx]) {
          const mult =
            curFG === 'sparse' ? 6.8 : curFG === 'neosoul' ? 4.2 : curFG === 'funk' ? 1.2 : 2.1;
          MusicEngine.playChord({
            midis: CHORD_VOICING[g.chd[idx]],
            when: idx === 0 ? when : pocketT,
            duration: dur * mult * g.gate,
            gain: 0.19,
            strum: g.strum,
          });
        }
        if (g.mel[idx]) {
          const mDur = curFG === 'sparse' ? dur * 3.8 : dur * 1.45 * g.gate;
          MusicEngine.playTone({
            midi: g.mel[idx],
            when: curFG === 'neosoul' ? pocketT : when,
            duration: mDur,
            gain: 0.22,
            wave: 'piano',
          });
        }

        scheduleUI(when, () => {
          matrixEl.querySelectorAll('.pr-cell').forEach((c) => {
            c.classList.toggle('now', Number(c.dataset.step) === idx);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 试听当前律动';
        matrixEl.querySelectorAll('.pr-cell').forEach((c) => c.classList.remove('now'));
      },
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        curFG = btn.dataset.fg;
        renderMatrix();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();
})();
