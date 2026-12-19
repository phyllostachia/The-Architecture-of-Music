(function () {
  // 保证页面内任意时刻只有一个实验台循环发声

  // =========================================================
  // 实验台 1：恒定 BPM 下的细分密度换挡台
  // =========================================================
  (function () {
    const playBtn = document.getElementById('sub-play');
    const bpmEl = document.getElementById('sub-bpm');
    const bpmVal = document.getElementById('sub-bpm-val');
    const kickChk = document.getElementById('sub-kick');
    const visBox = document.getElementById('sub-vis');
    const roDens = document.getElementById('sub-ro-dens');
    const roRate = document.getElementById('sub-ro-rate');
    const modeBtns = document.querySelectorAll('#sub-modes button');

    let mode = '2'; // '1' | '2' | '3' | '4' | 'ramp'
    const beatScale = [60, 64, 67, 72];
    const bassScale = [48, 48, 43, 45];

    function getSubsForBeat(beatIdx) {
      if (mode === 'ramp') return beatIdx + 1; // 1, 2, 3, 4 逐拍加密
      return Number(mode);
    }

    function getStepPlan() {
      // 返回 4 拍的展开步骤序列
      const plan = [];
      for (let b = 0; b < 4; b++) {
        const subs = getSubsForBeat(b);
        for (let s = 0; s < subs; s++) {
          plan.push({ beat: b, sub: s, subs });
        }
      }
      return plan;
    }

    function updateReadout() {
      const bpm = Number(bpmEl.value);
      bpmVal.textContent = `${bpm} BPM`;
      if (mode === 'ramp') {
        roDens.textContent = '1 → 2 → 3 → 4 逐拍爬坡';
        roRate.textContent = `${(bpm / 60).toFixed(2)} → ${((bpm * 4) / 60).toFixed(2)} 音/秒`;
      } else {
        const n = Number(mode);
        const names = { 1: '四分音符', 2: '八分音符', 3: '三连音', 4: '十六分音符' };
        roDens.textContent = `${n} 颗 / 拍 (${names[n]})`;
        roRate.textContent = `${((bpm * n) / 60).toFixed(2)} 音/秒`;
      }
    }

    function renderVis() {
      visBox.innerHTML = '';
      for (let b = 0; b < 4; b++) {
        const subs = getSubsForBeat(b);
        const grp = document.createElement('div');
        grp.className = 'meter-group';
        grp.style.flex = '1';
        for (let s = 0; s < subs; s++) {
          const d = document.createElement('div');
          d.className = 'm-dot' + (s === 0 ? ' head' : '');
          d.dataset.beat = b;
          d.dataset.sub = s;
          d.textContent = s === 0 ? `P${b + 1}` : '·';
          grp.appendChild(d);
        }
        visBox.appendChild(grp);
      }
    }

    let currentPlan = getStepPlan();
    renderVis();
    updateReadout();

    const sched = MusicEngine.createScheduler({
      getTotalSteps: () => currentPlan.length,
      getStepDur: (idx) => {
        const item = currentPlan[idx] || currentPlan[0];
        return 60 / Number(bpmEl.value) / item.subs;
      },
      onStep: (idx, when, dur, scheduleUI) => {
        const item = currentPlan[idx];
        if (!item) return;
        if (item.sub === 0 && kickChk.checked) {
          MusicEngine.playKick({ when, gain: item.beat === 0 ? 0.4 : 0.31 });
          MusicEngine.playBass({
            midi: bassScale[item.beat],
            when,
            duration: Math.min(0.45, dur * item.subs * 0.72),
            gain: 0.21,
          });
        }
        const pitch = beatScale[item.beat] + (item.sub % 2 === 1 ? 7 : 0);
        MusicEngine.playPluck({
          midi: pitch,
          when,
          duration: Math.max(0.08, dur * 0.78),
          gain: item.sub === 0 ? 0.19 : 0.11,
          brightness: item.sub === 0 ? 1.15 : 0.8,
        });
        MusicEngine.playHat({ when, gain: item.sub === 0 ? 0.08 : 0.045 });

        scheduleUI(when, () => {
          visBox.querySelectorAll('.m-dot').forEach((el) => {
            const match =
              Number(el.dataset.beat) === item.beat && Number(el.dataset.sub) === item.sub;
            el.classList.toggle('playing', match);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 启动脉冲';
        visBox.querySelectorAll('.m-dot').forEach((el) => el.classList.remove('playing'));
      },
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.sub;
        currentPlan = getStepPlan();
        sched.resetStep();
        renderVis();
        updateReadout();
      });
    });

    bpmEl.addEventListener('input', updateReadout);
    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 实验台 2：拍子重心体验台 (3/4 vs 6/8 vs 5/8 vs 7/8)
  // =========================================================
  (function () {
    const playBtn = document.getElementById('mtr-play');
    const bpmEl = document.getElementById('mtr-bpm');
    const bpmVal = document.getElementById('mtr-bpm-val');
    const melChk = document.getElementById('mtr-melody');
    const visBox = document.getElementById('mtr-vis');
    const tipEl = document.getElementById('mtr-tip');
    const modeBtns = document.querySelectorAll('#mtr-modes button');

    const METERS = {
      '3/4': {
        groups: [2, 2, 2],
        notes: [60, 67, 64, 67, 62, 67],
        bass: [48, null, 43, null, 48, null],
        tip: '3/4（2+2+2）：每 2 格翻一次重心，适合华尔兹、民谣与三拍旋舞，听出“蹦-嚓-嚓”的三脚架感。',
      },
      '6/8': {
        groups: [3, 3],
        notes: [60, 64, 67, 62, 65, 69],
        bass: [48, null, null, 43, null, null],
        tip: '6/8（3+3）：总长完全等于 3/4，却只剩第 1 格和第 4 格两个重心，像海浪摆锤般左右悠长摇晃。',
      },
      '5/8': {
        groups: [3, 2],
        notes: [64, 67, 71, 62, 67],
        bass: [45, null, null, 43, null],
        tip: '5/8（3+2）：一大步接一小步（一二三、一二），带着急切向前奔跑的不对称张力。',
      },
      '7/8a': {
        groups: [2, 2, 3],
        notes: [60, 67, 62, 67, 64, 67, 71],
        bass: [48, null, 45, null, 41, null, null],
        tip: '7/8（2+2+3）：前两步短促稳当，第三步拉长半格（短短长），是无数日系数字摇滚与游戏战斗曲的经典律动。',
      },
      '7/8b': {
        groups: [3, 2, 2],
        notes: [64, 67, 72, 62, 67, 60, 67],
        bass: [45, null, null, 43, null, 48, null],
        tip: '7/8（3+2+2）：第一步先跨出一个三格大步，随后连赶两步短步追平，起点感极强。',
      },
    };

    let curKey = '3/4';

    function getHeads(groups) {
      const heads = [];
      let pos = 0;
      groups.forEach((len, gIdx) => {
        heads.push({ pos, gIdx });
        pos += len;
      });
      return heads;
    }

    function renderMeter() {
      const m = METERS[curKey];
      visBox.innerHTML = '';
      let stepCursor = 0;
      m.groups.forEach((len, gIdx) => {
        const box = document.createElement('div');
        box.className = `meter-group len-${len}`;
        for (let k = 0; k < len; k++) {
          const d = document.createElement('div');
          d.className = 'm-dot' + (k === 0 ? ' head' : '');
          d.dataset.step = stepCursor;
          d.textContent = k === 0 ? (gIdx === 0 ? '强' : '次') : String(k + 1);
          box.appendChild(d);
          stepCursor++;
        }
        visBox.appendChild(box);
      });
      tipEl.textContent = m.tip;
    }
    renderMeter();

    bpmEl.addEventListener('input', () => {
      bpmVal.textContent = `${bpmEl.value} (1/8 脉冲/分)`;
    });

    const sched = MusicEngine.createScheduler({
      getTotalSteps: () => METERS[curKey].notes.length,
      getStepDur: () => 60 / Number(bpmEl.value),
      onStep: (idx, when, dur, scheduleUI) => {
        const m = METERS[curKey];
        const heads = getHeads(m.groups);
        const headInfo = heads.find((h) => h.pos === idx);
        const isDownbeat = idx === 0;
        const isGroupHead = Boolean(headInfo);

        if (isDownbeat) {
          MusicEngine.playKick({ when, gain: 0.36 });
          MusicEngine.playRim({ when, gain: 0.16, freq: 1120 });
        } else if (isGroupHead) {
          MusicEngine.playSnare({ when, ghost: true, gain: 0.13 });
          MusicEngine.playRim({ when, gain: 0.11, freq: 860 });
        } else {
          MusicEngine.playHat({ when, gain: 0.065 });
        }

        if (m.bass[idx]) {
          MusicEngine.playBass({ midi: m.bass[idx], when, duration: dur * 1.6, gain: 0.19 });
        }
        if (melChk.checked) {
          MusicEngine.playPluck({
            midi: m.notes[idx],
            when,
            duration: dur * (isGroupHead ? 1.05 : 0.72),
            gain: isDownbeat ? 0.21 : isGroupHead ? 0.17 : 0.11,
            brightness: isGroupHead ? 1.2 : 0.75,
          });
        }

        scheduleUI(when, () => {
          visBox.querySelectorAll('.m-dot').forEach((el) => {
            el.classList.toggle('playing', Number(el.dataset.step) === idx);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 播放循环';
        visBox.querySelectorAll('.m-dot').forEach((el) => el.classList.remove('playing'));
      },
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        curKey = btn.dataset.mtr;
        sched.resetStep();
        renderMeter();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 实验台 3：四种重音手段与 4/4 跨拍分组染色台
  // =========================================================
  (function () {
    const playBtn = document.getElementById('acc-play');
    const gridEl = document.getElementById('acc-grid');
    const meanBtns = document.querySelectorAll('#acc-means button');
    const grpBtns = document.querySelectorAll('#acc-presets button');

    let mean = 'dyn'; // 'flat' | 'dyn' | 'dur' | 'pitch'
    let heads = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0]; // 3+3+3+3+4

    const GROUP_PRESETS = {
      4444: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      33334: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      332: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      556: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    };

    function renderGrid() {
      gridEl.innerHTML = '';
      heads.forEach((h, i) => {
        const c = document.createElement('div');
        c.className = 'group-cell' + (h ? ' is-head' : '') + (i % 4 === 0 && !h ? ' is-sub' : '');
        c.innerHTML = `<span>${i + 1}</span><span class="sub-tag">${h ? '重音' : i % 4 === 0 ? '正拍' : '·'}</span>`;
        c.addEventListener('click', () => {
          heads[i] = heads[i] ? 0 : 1;
          renderGrid();
        });
        gridEl.appendChild(c);
      });
    }
    renderGrid();

    const sched = MusicEngine.createScheduler({
      totalSteps: 16,
      getStepDur: () => 60 / 108 / 4, // 108 BPM 的 16 分音符
      onStep: (idx, when, dur, scheduleUI) => {
        // 微弱底层正拍参考（仅点击鼓边轻叩第 1 拍和第 3 拍帮助定位 4/4 参照）
        if (idx === 0 || idx === 8) {
          MusicEngine.playClick(idx === 0, when);
        }

        const isHead = heads[idx] === 1;
        let midi = 64;
        let gain = 0.17;
        let length = dur * 0.52;
        let bright = 1.0;

        if (mean === 'flat') {
          midi = 64;
          gain = 0.16;
          length = dur * 0.5;
          bright = 0.9;
        } else if (mean === 'dyn') {
          midi = 64;
          gain = isHead ? 0.28 : 0.085;
          length = dur * 0.52;
          bright = isHead ? 1.45 : 0.65;
        } else if (mean === 'dur') {
          // 仅通过时值长度区分重心，MIDI 力度与音高完全恒定
          midi = 64;
          gain = 0.17;
          length = isHead ? dur * 2.15 : dur * 0.34;
          bright = 1.0;
        } else if (mean === 'pitch') {
          // 仅通过音高跳进区分重心，力度与时长完全一致
          midi = isHead ? 72 : 60;
          gain = 0.17;
          length = dur * 0.52;
          bright = 1.0;
        }

        MusicEngine.playPluck({ midi, when, duration: length, gain, brightness: bright });

        scheduleUI(when, () => {
          gridEl.querySelectorAll('.group-cell').forEach((el, i) => {
            el.classList.toggle('playing', i === idx);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 播放 16 步骨架';
        gridEl.querySelectorAll('.group-cell').forEach((el) => el.classList.remove('playing'));
      },
    });

    meanBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        meanBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mean = btn.dataset.mean;
      });
    });

    grpBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        grpBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        heads = [...GROUP_PRESETS[btn.dataset.grp]];
        renderGrid();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 图 5-2：节奏动机四小节演化一键试听
  // =========================================================
  (function () {
    document.getElementById('motif-play-btn').addEventListener('click', () => {
      MusicEngine.stopLoop();
      const ctx = MusicEngine.ensureContext();
      const b = 60 / 104;
      const t0 = ctx.currentTime + 0.05;
      // 16 拍稳固脉冲参照
      for (let i = 0; i < 16; i++) {
        MusicEngine.playClick(i % 4 === 0, t0 + i * b);
        if (i % 4 === 0) {
          const roots = [48, 45, 41, 43];
          MusicEngine.playBass({
            midi: roots[i / 4],
            when: t0 + i * b,
            duration: b * 3.4,
            gain: 0.16,
          });
        }
      }
      // 动机演化：短-短-长 (0.5, 0.5, 1.5) -> 上移 -> 截断加密 -> 高音定格留白
      const notes = [
        // Bar 1
        { m: 60, s: 0.0, d: 0.45, g: 0.2 },
        { m: 62, s: 0.5, d: 0.45, g: 0.22 },
        { m: 64, s: 1.0, d: 1.45, g: 0.27 },
        // Bar 2
        { m: 62, s: 4.0, d: 0.45, g: 0.21 },
        { m: 64, s: 4.5, d: 0.45, g: 0.23 },
        { m: 67, s: 5.0, d: 1.45, g: 0.28 },
        // Bar 3 (截断成两次紧凑推进)
        { m: 64, s: 8.0, d: 0.45, g: 0.22 },
        { m: 67, s: 8.5, d: 0.45, g: 0.24 },
        { m: 69, s: 9.0, d: 0.85, g: 0.27 },
        { m: 67, s: 10.0, d: 0.45, g: 0.23 },
        { m: 69, s: 10.5, d: 0.45, g: 0.26 },
        { m: 72, s: 11.0, d: 0.85, g: 0.3 },
        // Bar 4 (高音长音定格 + 第 14~16 拍充分留白)
        { m: 69, s: 12.0, d: 0.45, g: 0.24 },
        { m: 72, s: 12.5, d: 0.45, g: 0.26 },
        { m: 74, s: 13.0, d: 1.75, g: 0.31 },
      ];
      notes.forEach((n) => {
        MusicEngine.playTone({
          midi: n.m,
          when: t0 + n.s * b,
          duration: n.d * b,
          gain: n.g,
          wave: 'piano',
        });
      });
    });
  })();

  // =========================================================
  // 实验台 4：疏密对比、抽空与音长呼吸编排器
  // =========================================================
  (function () {
    const playBtn = document.getElementById('spc-play');
    const gridEl = document.getElementById('spc-grid');
    const gateEl = document.getElementById('spc-gate');
    const gateVal = document.getElementById('spc-gate-val');
    const bpmEl = document.getElementById('spc-bpm');
    const bpmVal = document.getElementById('spc-bpm-val');
    const presetBtns = document.querySelectorAll('#spc-presets button');

    const PRESETS = {
      full: [3, 2, 2, 2, 3, 2, 2, 2, 3, 2, 2, 2, 3, 2, 2, 2],
      breathe: [3, 0, 2, 1, 0, 2, 3, 0, 2, 1, 3, 0, 0, 0, 0, 0],
      hole1: [0, 0, 3, 0, 2, 0, 2, 1, 0, 3, 0, 2, 2, 0, 1, 0],
      staccato: [3, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 3, 0, 0, 0],
    };
    const scale = [60, 62, 64, 67, 69, 72, 67, 64, 60, 64, 67, 69, 72, 69, 67, 64];
    let steps = [...PRESETS.breathe];

    function renderGrid() {
      gridEl.innerHTML = '';
      steps.forEach((lvl, i) => {
        const c = document.createElement('div');
        c.className =
          'step-cell' + (i % 4 === 0 ? ' beat-head' : '') + (lvl === 3 ? ' accent' : '');
        const bar = document.createElement('div');
        bar.className = 'vel-bar';
        bar.style.height = lvl === 0 ? '0%' : lvl === 1 ? '35%' : lvl === 2 ? '64%' : '92%';
        const lbl = document.createElement('span');
        lbl.textContent = i + 1;
        c.appendChild(bar);
        c.appendChild(lbl);
        c.addEventListener('click', () => {
          // 0 -> 2 -> 3 -> 1 -> 0 方便编辑
          const cycle = [2, 3, 1, 0];
          steps[i] = cycle[(cycle.indexOf(steps[i]) + 1) % cycle.length];
          renderGrid();
        });
        gridEl.appendChild(c);
      });
    }
    renderGrid();

    function syncLabels() {
      const g = Number(gateEl.value);
      const tag = g < 35 ? '极短断奏' : g < 65 ? '有空气感' : g < 85 ? '饱满连贯' : '粘连拖满';
      gateVal.textContent = `${g}%（${tag}）`;
      bpmVal.textContent = `${bpmEl.value} BPM`;
    }
    syncLabels();
    gateEl.addEventListener('input', syncLabels);
    bpmEl.addEventListener('input', syncLabels);

    const sched = MusicEngine.createScheduler({
      totalSteps: 16,
      getStepDur: () => 60 / Number(bpmEl.value) / 4,
      onStep: (idx, when, dur, scheduleUI) => {
        if (idx % 4 === 0) {
          MusicEngine.playKick({ when, gain: idx === 0 ? 0.34 : 0.24 });
        }
        if (idx === 4 || idx === 12) {
          MusicEngine.playSnare({ when, gain: 0.16 });
        }
        const lvl = steps[idx];
        if (lvl > 0) {
          const gains = [0, 0.1, 0.18, 0.28];
          const gate = Number(gateEl.value) / 100;
          MusicEngine.playTone({
            midi: scale[idx],
            when,
            duration: Math.max(0.035, dur * gate),
            gain: gains[lvl],
            release: gate > 0.85 ? 0.12 : 0.04,
            wave: 'piano',
          });
        }
        scheduleUI(when, () => {
          gridEl.querySelectorAll('.step-cell').forEach((el, i) => {
            el.classList.toggle('playing', i === idx);
          });
        });
      },
      onStop: () => {
        playBtn.textContent = '▶ 播放循环';
        gridEl.querySelectorAll('.step-cell').forEach((el) => el.classList.remove('playing'));
      },
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        presetBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        steps = [...PRESETS[btn.dataset.spc]];
        if (btn.dataset.spc === 'full') gateEl.value = 92;
        else if (btn.dataset.spc === 'staccato') gateEl.value = 30;
        else gateEl.value = 48;
        syncLabels();
        renderGrid();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();

  // =========================================================
  // 实验台 5：双手独立节奏层示范器
  // =========================================================
  (function () {
    const playBtn = document.getElementById('hnd-play');
    const bpmEl = document.getElementById('hnd-bpm');
    const bpmVal = document.getElementById('hnd-bpm-val');
    const lhChk = document.getElementById('hnd-lh');
    const rhChk = document.getElementById('hnd-rh');
    const descEl = document.getElementById('hnd-desc');
    const modeBtns = document.querySelectorAll('#hnd-modes button');

    let mode = 'steady_sync';
    const DESC = {
      steady_sync:
        '① 左手稳稳踩住 1-2-3-4 拍（C3/G3 交替），右手走入 3+3+2 的切分句子，两只手互不带偏。',
      interlock:
        '② 拉链咬合：左手打在正拍 1, 2, 3, 4，右手只落在反拍 & 的空隙里，听上去像一条无缝衔接的滚珠。',
      two_three:
        '③ 二对三：左手每拍走 2 下（1 & 2 &），右手同时在同一拍里均匀滚出 3 下三连音（1-trip-let），在第 1 拍重新重合。',
      swap: '④ 角色反转：右手稳定点奏均等八分双音当做节奏地基，左手低音反而在反拍与切分上跳跃呼吸。',
    };

    bpmEl.addEventListener('input', () => {
      bpmVal.textContent = `${bpmEl.value} BPM`;
    });

    // 为统一调度 1/2 拍与 1/3 拍，采用 1 拍 = 12 最小公倍格 (共 48 格 = 4 拍)
    const sched = MusicEngine.createScheduler({
      totalSteps: 48,
      getStepDur: () => 60 / Number(bpmEl.value) / 12,
      onStep: (idx, when, dur, scheduleUI) => {
        const beat = Math.floor(idx / 12);
        const sub12 = idx % 12;
        const beatSec = 60 / Number(bpmEl.value);

        // 节拍器微弱提示
        if (sub12 === 0 && !lhChk.checked && !rhChk.checked) {
          MusicEngine.playClick(beat === 0, when);
        }

        if (mode === 'steady_sync') {
          if (lhChk.checked && sub12 === 0) {
            MusicEngine.playTone({
              midi: beat % 2 === 0 ? 48 : 43,
              when,
              duration: beatSec * 0.72,
              gain: 0.23,
              wave: 'piano',
            });
          }
          // 右手 16分划分下 (每格=3) 在全局格 0, 9, 18, 24, 33, 42 落键 (3+3+2 感觉)
          const rhMap = { 0: 64, 9: 67, 18: 72, 24: 71, 33: 67, 42: 64 };
          if (rhChk.checked && rhMap[idx]) {
            MusicEngine.playTone({
              midi: rhMap[idx],
              when,
              duration: beatSec * 0.45,
              gain: 0.24,
              wave: 'piano',
            });
          }
        } else if (mode === 'interlock') {
          if (lhChk.checked && sub12 === 0) {
            MusicEngine.playTone({
              midi: beat % 2 === 0 ? 48 : 43,
              when,
              duration: beatSec * 0.35,
              gain: 0.23,
              wave: 'piano',
            });
          }
          if (rhChk.checked && sub12 === 6) {
            const pitches = [64, 67, 69, 67];
            MusicEngine.playTone({
              midi: pitches[beat],
              when,
              duration: beatSec * 0.35,
              gain: 0.23,
              wave: 'piano',
            });
          }
        } else if (mode === 'two_three') {
          if (lhChk.checked && (sub12 === 0 || sub12 === 6)) {
            MusicEngine.playTone({
              midi: sub12 === 0 ? 48 : 55,
              when,
              duration: beatSec * 0.4,
              gain: sub12 === 0 ? 0.24 : 0.17,
              wave: 'piano',
            });
          }
          if (rhChk.checked && (sub12 === 0 || sub12 === 4 || sub12 === 8)) {
            const tri = [64, 67, 72];
            MusicEngine.playTone({
              midi: tri[sub12 / 4],
              when,
              duration: beatSec * 0.28,
              gain: sub12 === 0 ? 0.23 : 0.17,
              wave: 'piano',
            });
          }
        } else if (mode === 'swap') {
          // 右手稳定八分双音 (sub12 === 0, 6)
          if (rhChk.checked && (sub12 === 0 || sub12 === 6)) {
            MusicEngine.playChord({
              midis: [64, 67],
              when,
              duration: beatSec * 0.34,
              gain: sub12 === 0 ? 0.18 : 0.12,
            });
          }
          // 左手切分低音线 (0, 9, 18, 24, 30, 42)
          const lhMap = { 0: 48, 9: 48, 18: 41, 24: 41, 30: 43, 42: 45 };
          if (lhChk.checked && lhMap[idx]) {
            MusicEngine.playTone({
              midi: lhMap[idx],
              when,
              duration: beatSec * 0.5,
              gain: 0.26,
              wave: 'piano',
            });
          }
        }
      },
      onStop: () => {
        playBtn.textContent = '▶ 播放示范';
      },
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.hnd;
        descEl.textContent = DESC[mode];
        sched.resetStep();
      });
    });

    MusicLabs.bindLoop(playBtn, sched);
  })();
})();
