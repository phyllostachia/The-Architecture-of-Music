(function () {
  // --- 可演奏两八度键盘 (C3=48 至 C5=72) ---
  const svg = document.getElementById('kb-svg');
  const roName = document.getElementById('ro-name');
  const roMidi = document.getElementById('ro-midi');
  const roFreq = document.getElementById('ro-freq');
  const roInterval = document.getElementById('ro-interval');
  const btnSingle = document.getElementById('kb-mode-single');
  const btnInterval = document.getElementById('kb-mode-interval');

  let intervalMode = true;
  let anchorMidi = null;

  const intervalNames = [
    '纯一度 (0 半音)',
    '小二度 (1 半音)',
    '大二度 (2 半音)',
    '小三度 (3 半音)',
    '大三度 (4 半音)',
    '纯四度 (5 半音)',
    '三全音 / 增四减五 (6 半音)',
    '纯五度 (7 半音)',
    '小六度 (8 半音)',
    '大六度 (9 半音)',
    '小七度 (10 半音)',
    '大七度 (11 半音)',
    '纯八度 (12 半音)',
  ];

  const whiteSemis = [0, 2, 4, 5, 7, 9, 11];
  const whiteLabels = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const keyElements = new Map();

  // 构建 15 个白键 (C3..C5) 与 10 个黑键
  const wWidth = 44;
  const wHeight = 148;
  const bWidth = 27;
  const bHeight = 92;
  const offsetX = 20;

  const whiteGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const blackGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const labelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  let wIndex = 0;
  for (let midi = 48; midi <= 72; midi++) {
    const semi = midi % 12;
    const oct = Math.floor(midi / 12) - 1;
    const wPos = whiteSemis.indexOf(semi);
    if (wPos !== -1) {
      const x = offsetX + wIndex * wWidth;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', 10);
      rect.setAttribute('width', wWidth);
      rect.setAttribute('height', wHeight);
      rect.setAttribute('rx', 2);
      rect.setAttribute('class', 'w-key');
      rect.dataset.midi = midi;
      whiteGroup.appendChild(rect);
      keyElements.set(midi, rect);

      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', x + wWidth / 2);
      txt.setAttribute('y', 144);
      txt.setAttribute('font-size', semi === 0 ? '11.5' : '10');
      txt.setAttribute('font-weight', semi === 0 ? '700' : '400');
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('pointer-events', 'none');
      txt.style.fill = semi === 0 ? 'var(--accent)' : '#555';
      txt.textContent = semi === 0 ? `C${oct}` : whiteLabels[wPos];
      labelGroup.appendChild(txt);

      wIndex++;
    } else {
      // 黑键位于上一个白键与下一个白键交界处
      const x = offsetX + wIndex * wWidth - bWidth / 2;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', 10);
      rect.setAttribute('width', bWidth);
      rect.setAttribute('height', bHeight);
      rect.setAttribute('rx', 2);
      rect.setAttribute('class', 'b-key');
      rect.dataset.midi = midi;
      blackGroup.appendChild(rect);
      keyElements.set(midi, rect);
    }
  }

  svg.appendChild(whiteGroup);
  svg.appendChild(blackGroup);
  svg.appendChild(labelGroup);

  function flashKey(midi, cls = 'active', ms = 420) {
    const el = keyElements.get(midi);
    if (!el) return;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  function clearAnchors() {
    keyElements.forEach((el) => el.classList.remove('anchor-mark'));
  }

  function onKeyTrigger(midi) {
    const freq = MusicEngine.midiToFreq(midi);
    roName.textContent = MusicEngine.midiToName(midi);
    roMidi.textContent = midi;
    roFreq.textContent = `${freq.toFixed(1)} Hz`;

    if (!intervalMode) {
      MusicEngine.playTone({ midi, duration: 0.55, gain: 0.25, wave: 'piano' });
      flashKey(midi);
      roInterval.textContent = '单音模式';
    } else {
      if (anchorMidi === null) {
        anchorMidi = midi;
        clearAnchors();
        keyElements.get(midi)?.classList.add('anchor-mark');
        MusicEngine.playTone({ midi, duration: 0.55, gain: 0.25, wave: 'piano' });
        roInterval.textContent = `已锁定基准音 ${MusicEngine.midiToName(midi)}，请再点第二个键`;
      } else {
        const diff = Math.abs(midi - anchorMidi);
        const label =
          diff <= 12 ? intervalNames[diff] : `复音程 (${diff} 半音 / 八度+${diff % 12})`;
        roInterval.textContent = `${MusicEngine.midiToName(anchorMidi)} → ${MusicEngine.midiToName(midi)}：${label}`;
        MusicEngine.playTone({ midi: anchorMidi, duration: 0.7, gain: 0.21, wave: 'piano' });
        MusicEngine.playTone({ midi, duration: 0.7, gain: 0.21, wave: 'piano' });
        flashKey(midi, 'active', 650);
        setTimeout(() => {
          clearAnchors();
          anchorMidi = null;
        }, 650);
      }
    }
  }

  keyElements.forEach((el, midi) => {
    el.addEventListener('mousedown', () => onKeyTrigger(midi));
  });

  btnSingle.addEventListener('click', () => {
    intervalMode = false;
    anchorMidi = null;
    clearAnchors();
    btnSingle.classList.add('active');
    btnInterval.classList.remove('active');
    roInterval.textContent = '单音模式';
  });

  btnInterval.addEventListener('click', () => {
    intervalMode = true;
    anchorMidi = null;
    clearAnchors();
    btnInterval.classList.add('active');
    btnSingle.classList.remove('active');
    roInterval.textContent = '点击第一个键锁定基准音';
  });

  // --- 12 种音程速听按钮组 ---
  const intContainer = document.getElementById('interval-btns');
  const shortIntList = [
    { s: 1, name: '小二度 (1)' },
    { s: 2, name: '大二度 (2)' },
    { s: 3, name: '小三度 (3)' },
    { s: 4, name: '大三度 (4)' },
    { s: 5, name: '纯四度 (5)' },
    { s: 6, name: '三全音 (6)' },
    { s: 7, name: '纯五度 (7)' },
    { s: 8, name: '小六度 (8)' },
    { s: 9, name: '大六度 (9)' },
    { s: 10, name: '小七度 (10)' },
    { s: 11, name: '大七度 (11)' },
    { s: 12, name: '纯八度 (12)' },
  ];
  shortIntList.forEach((item) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = item.name;
    b.addEventListener('click', () => {
      const ctx = MusicEngine.ensureContext();
      const t = ctx.currentTime + 0.02;
      const m1 = 60,
        m2 = 60 + item.s;
      MusicEngine.playTone({ midi: m1, duration: 0.28, gain: 0.22, when: t, wave: 'piano' });
      MusicEngine.playTone({ midi: m2, duration: 0.28, gain: 0.22, when: t + 0.32, wave: 'piano' });
      MusicEngine.playTone({ midi: m1, duration: 0.75, gain: 0.2, when: t + 0.7, wave: 'piano' });
      MusicEngine.playTone({ midi: m2, duration: 0.75, gain: 0.2, when: t + 0.7, wave: 'piano' });
      flashKey(m1, 'anchor-mark', 1400);
      flashKey(m2, 'active', 1400);
    });
    intContainer.appendChild(b);
  });

  // --- 音区清晰度对比 ---
  function playDyad(m1, m2) {
    MusicEngine.playTone({ midi: m1, duration: 1.15, gain: 0.24, wave: 'piano' });
    MusicEngine.playTone({ midi: m2, duration: 1.15, gain: 0.24, wave: 'piano' });
  }
  document.getElementById('reg-low').addEventListener('click', () => playDyad(36, 40));
  document.getElementById('reg-mid').addEventListener('click', () => playDyad(60, 64));
  document.getElementById('reg-high').addEventListener('click', () => playDyad(84, 88));
})();
