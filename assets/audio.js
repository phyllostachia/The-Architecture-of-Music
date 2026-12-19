(function () {
  let activeStop = null;
  let scheduledOutput = null;
  window.addEventListener('pagehide', () => activeStop?.());
  // 轻量合成声音引擎（无需外部音频采样，支持离线发音）
  const MusicEngine = {
    ctx: null,
    stopLoop() {
      activeStop?.();
    },

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return this.ctx;
    },

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    },

    midiToName(midi) {
      const names = [
        'C',
        'C♯/D♭',
        'D',
        'D♯/E♭',
        'E',
        'F',
        'F♯/G♭',
        'G',
        'G♯/A♭',
        'A',
        'A♯/B♭',
        'B',
      ];
      const octave = Math.floor(midi / 12) - 1;
      return names[midi % 12] + octave;
    },

    /**
     * 播放单个音符
     * @param {Object} opts - { freq, midi, duration, gain, wave, when, attack, release }
     */
    playTone(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const freq = opts.freq || this.midiToFreq(opts.midi ?? 60);
      const duration = opts.duration ?? 0.45;
      const peakGain = opts.gain ?? 0.24;
      const wave = opts.wave || 'piano'; // 'sine' | 'triangle' | 'sawtooth' | 'piano'
      const attack = opts.attack ?? 0.012;
      const release = opts.release ?? 0.18;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(peakGain, now + attack);

      if (wave === 'piano') {
        // 温润的电钢/木钢琴混合泛音色，适合长时间试听乐理谱例
        master.gain.exponentialRampToValueAtTime(
          Math.max(0.0001, peakGain * 0.42),
          now + attack + duration * 0.55,
        );
        master.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(5200, freq * 6.5), now);
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(400, freq * 2.1),
          now + duration + release,
        );

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 2, now);
        g2.gain.setValueAtTime(0.22, now);

        osc1.connect(filter);
        osc2.connect(g2);
        g2.connect(filter);
        filter.connect(master);
        master.connect(scheduledOutput ?? ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + release + 0.04);
        osc2.stop(now + duration + release + 0.04);
      } else {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(wave === 'sawtooth' ? Math.min(3600, freq * 5) : 8000, now);

        master.gain.setValueAtTime(peakGain, now + Math.max(attack, duration - 0.02));
        master.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);

        osc.connect(filter);
        filter.connect(master);
        master.connect(scheduledOutput ?? ctx.destination);

        osc.start(now);
        osc.stop(now + duration + release + 0.04);
      }
    },

    /**
     * 节拍器木鱼/短脉冲声
     */
    playClick(accent = false, when) {
      const ctx = this.ensureContext();
      const now = when !== undefined ? when : ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1180 : 780, now);
      osc.frequency.exponentialRampToValueAtTime(accent ? 620 : 420, now + 0.035);
      gain.gain.setValueAtTime(accent ? 0.26 : 0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(scheduledOutput ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    },

    _noiseBuffer: null,

    getNoiseBuffer() {
      const ctx = this.ensureContext();
      if (!this._noiseBuffer || this._noiseBuffer.sampleRate !== ctx.sampleRate) {
        const len = Math.floor(ctx.sampleRate * 1.0);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this._noiseBuffer = buf;
      }
      return this._noiseBuffer;
    },

    /**
     * 底鼓（低频下潜正弦 + 极短起音冲击）
     */
    playKick(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const peak = opts.gain ?? 0.4;

      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(env);
      env.connect(scheduledOutput ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);

      const click = ctx.createOscillator();
      const cEnv = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(320, now);
      click.frequency.exponentialRampToValueAtTime(90, now + 0.018);
      cEnv.gain.setValueAtTime(peak * 0.28, now);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      click.connect(cEnv);
      cEnv.connect(scheduledOutput ?? ctx.destination);
      click.start(now);
      click.stop(now + 0.026);
    },

    /**
     * 军鼓 / 幽灵音（木质鼓腔基频 + 带通噪声砂响）
     */
    playSnare(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const ghost = Boolean(opts.ghost);
      const peak = opts.gain ?? (ghost ? 0.075 : 0.24);
      const dur = ghost ? 0.075 : 0.16;

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer();
      const filter = ctx.createBiquadFilter();
      filter.type = ghost ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(ghost ? 2100 : 1200, now);
      if (ghost) filter.Q.setValueAtTime(1.4, now);
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, now);
      nEnv.gain.linearRampToValueAtTime(peak, now + 0.003);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(nEnv);
      nEnv.connect(scheduledOutput ?? ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);

      const body = ctx.createOscillator();
      const bEnv = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(ghost ? 215 : 186, now);
      body.frequency.exponentialRampToValueAtTime(ghost ? 155 : 118, now + 0.055);
      bEnv.gain.setValueAtTime(peak * (ghost ? 0.45 : 0.72), now);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, now + (ghost ? 0.05 : 0.095));
      body.connect(bEnv);
      bEnv.connect(scheduledOutput ?? ctx.destination);
      body.start(now);
      body.stop(now + 0.11);
    },

    /**
     * 踩镲（闭镲 / 开镲，干净的高通噪声片）
     */
    playHat(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const open = Boolean(opts.open);
      const peak = opts.gain ?? 0.1;
      const dur = open ? 0.22 : 0.042;

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer();
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(open ? 6800 : 7800, now);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(10200, now);
      bp.Q.setValueAtTime(0.8, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(hp);
      hp.connect(bp);
      bp.connect(env);
      env.connect(scheduledOutput ?? ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    },

    /**
     * 鼓边 / 响棒叩击（用于展示拍点、重音分组、动机骨架）
     */
    playRim(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const peak = opts.gain ?? 0.2;
      const freq = opts.freq ?? 920;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.025);
      osc2.frequency.setValueAtTime(freq * 2.1, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.35, now);
      osc.connect(g);
      osc2.connect(g2);
      g2.connect(g);
      g.connect(scheduledOutput ?? ctx.destination);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.06);
      osc2.stop(now + 0.06);
    },

    /**
     * 暖润贝斯（稳住低频与根音）
     */
    playBass(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const freq = opts.freq || this.midiToFreq(opts.midi ?? 45);
      const dur = opts.duration ?? 0.28;
      const peak = opts.gain ?? 0.24;
      const release = opts.release ?? 0.06;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq, now);

      const subG = ctx.createGain();
      subG.gain.setValueAtTime(0.28, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1100, freq * 7), now);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(180, freq * 2.4),
        now + Math.max(0.08, dur * 0.85),
      );
      filter.Q.setValueAtTime(1.1, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.008);
      env.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, peak * 0.65),
        now + Math.max(0.04, dur * 0.5),
      );
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + release);

      osc1.connect(filter);
      osc2.connect(subG);
      subG.connect(filter);
      filter.connect(env);
      env.connect(scheduledOutput ?? ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + release + 0.03);
      osc2.stop(now + dur + release + 0.03);
    },

    /**
     * 弹拨 / 音型 Pluck（清晰颗粒感，用于细分与错位演示）
     */
    playPluck(opts = {}) {
      const ctx = this.ensureContext();
      const now = opts.when ?? ctx.currentTime;
      const freq = opts.freq || this.midiToFreq(opts.midi ?? 69);
      const dur = opts.duration ?? 0.22;
      const peak = opts.gain ?? 0.17;
      const bright = opts.brightness ?? 1;

      const osc = ctx.createOscillator();
      osc.type = opts.wave || 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(5800, freq * 6.5 * bright), now);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(420, freq * 1.9),
        now + Math.max(0.06, dur * 0.9),
      );

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.06);

      osc.connect(filter);
      filter.connect(env);
      env.connect(scheduledOutput ?? ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.09);
    },

    /**
     * 温润电钢和弦（支持微滚奏 strum，单位秒）
     */
    playChord(opts = {}) {
      const midis = opts.midis || [60, 64, 67];
      const baseTime = opts.when !== undefined ? opts.when : this.ensureContext().currentTime;
      const strum = opts.strum ?? 0;
      const totalGain = opts.gain ?? 0.22;
      const perVoice = totalGain / Math.max(2, Math.sqrt(midis.length));
      midis.forEach((m, idx) => {
        this.playTone({
          midi: m,
          when: baseTime + idx * strum,
          duration: opts.duration ?? 0.35,
          gain: perVoice * (idx === midis.length - 1 ? 1.08 : 0.96),
          attack: opts.attack ?? 0.008,
          release: opts.release ?? 0.14,
          wave: opts.wave || 'piano',
        });
      });
    },

    /**
     * 高精度 Web Audio 前瞻调度器（避免 setTimeout 抖动破坏微时值/摇摆听感）
     */
    createScheduler(cfg) {
      let output;
      const stop = () => {
        if (!running) return;
        running = false;
        activeStop = null;
        runId++;
        clearInterval(timerId);
        clearUITimers();
        // 连同前瞻窗口里已排好、尚未响起的音符一起淡出。
        const now = output.context.currentTime;
        output.gain.setValueAtTime(1, now);
        output.gain.linearRampToValueAtTime(0, now + 0.012);
        output = null;
        cfg.onStop?.();
      };
      let running = false;
      let timerId = null;
      let nextTime = 0;
      let stepIdx = 0;
      let runId = 0;
      const uiTimers = new Set();
      const lookahead = cfg.lookahead ?? 0.12;
      const interval = cfg.interval ?? 22;

      const clearUITimers = () => {
        uiTimers.forEach((id) => clearTimeout(id));
        uiTimers.clear();
      };

      const scheduleUI = (when, fn) => {
        const ctx = this.ensureContext();
        const myRun = runId;
        const delay = Math.max(0, (when - ctx.currentTime) * 1000);
        const id = setTimeout(() => {
          uiTimers.delete(id);
          if (running && myRun === runId) fn();
        }, delay);
        uiTimers.add(id);
      };

      const tick = () => {
        if (!running) return;
        const ctx = this.ensureContext();
        while (nextTime < ctx.currentTime + lookahead) {
          const stepDur = cfg.getStepDur(stepIdx);
          if (!Number.isFinite(stepDur) || stepDur <= 0) {
            stop();
            throw new RangeError('步长必须为正且有限');
          }
          // 只在同步调度期间路由声音，独立试听仍走默认输出。
          scheduledOutput = output;
          try {
            cfg.onStep(stepIdx, nextTime, stepDur, scheduleUI);
          } catch (error) {
            stop();
            throw error;
          } finally {
            scheduledOutput = null;
          }
          if (!running) return;
          nextTime += stepDur;
          const total =
            typeof cfg.getTotalSteps === 'function' ? cfg.getTotalSteps() : (cfg.totalSteps ?? 16);
          stepIdx = (stepIdx + 1) % total;
        }
      };

      return {
        start() {
          if (running) return;
          const ctx = MusicEngine.ensureContext();
          activeStop?.();
          activeStop = stop;
          output = ctx.createGain();
          output.connect(ctx.destination);
          running = true;
          runId++;
          stepIdx = 0;
          nextTime = ctx.currentTime + 0.08;
          tick();
          if (running) timerId = setInterval(tick, interval);
        },
        stop,
        resetStep() {
          stepIdx = 0;
        },
        isRunning() {
          return running;
        },
      };
    },
  };

  window.MusicEngine = MusicEngine;
})();
