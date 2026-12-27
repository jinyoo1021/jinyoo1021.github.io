(function () {
  const root = document.getElementById('record-player');
  const $ = (selector) => root.querySelector(selector);
  const disc = $('.disc'), discButton = $('.disc-button'), nameInput = $('.name'), volumeInput = $('.volume');

  // Each letter is 3 dots wide and 5 tall: one octal digit per row.
  const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247' };
  const NOTES = [784, 659.3, 587.3, 523.3, 392];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let letters, columns, slots;
  let angle = 0, step = -1, end = 0, frame;
  let playing = false, held = false, scratching = false, fast = false;
  let from = 0, dragged = 0;
  let audio, master, dust, crackle;

  const columnsOf = (text) => [...text].flatMap((c, i) => {
    const letter = c === ' ' ? [[0, 0, 0, 0, 0]] : [4, 2, 1].map((bit) => [...FONT[c]].map((row) => (row & bit ? 1 : 0)));
    return i ? [[0, 0, 0, 0, 0], ...letter] : letter;
  });

  function press() {
    letters = nameInput.value.normalize('NFD').toUpperCase().replace(/[^A-Z ]/g, '').trim();
    columns = columnsOf(letters);
    // One turn of the record is the whole name plus four silent steps.
    slots = columns.length + 4;

    const size = Math.min(4.2, 58 * 2 * Math.PI / slots * 0.42);
    $('.pits').replaceChildren(...columns.flatMap((column, i) => column.flatMap((on, row) => {
      if (!on) return [];
      const a = (20 - i * 360 / slots) * Math.PI / 180, r = 98 - row * 10;
      const pit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      pit.setAttribute('cx', 112 + r * Math.cos(a));
      pit.setAttribute('cy', 124 + r * Math.sin(a));
      pit.setAttribute('r', size);
      pit.dataset.step = i;
      return [pit];
    })));

    $('.dots').replaceChildren(...NOTES.map((_, row) => {
      const line = document.createElement('div');
      line.className = 'dot-row';
      line.append(...columns.map((column, i) => {
        const dot = document.createElement('span');
        dot.className = column[row] ? 'dot lit' : 'dot';
        dot.dataset.step = i;
        return dot;
      }));
      return line;
    }));
    $('.dots').setAttribute('aria-label', letters ? letters + ' in lit dots' : 'No letters yet');

    const label = $('.disc-label');
    label.textContent = letters;
    label.setAttribute('font-size', Math.min(14, 74 / Math.max(letters.length, 1)));
  }

  function update() {
    const status = !letters ? 'Letters A to Z only' : scratching ? 'Scratching' : playing ? 'Playing' : 'Ready';
    // Rewriting the same text would make screen readers announce it again.
    if ($('.status').textContent !== status) $('.status').textContent = status;
    $('.key-play').textContent = playing ? 'Stop' : 'Play';
    discButton.setAttribute('aria-label', (playing ? 'Stop' : 'Play') + ' the record');
    $('.arm').style.transform = `rotate(${playing || scratching ? 18 + 12 * Math.max(step, 0) / slots : 0}deg)`;
    for (const pit of $('.pits').children) pit.setAttribute('fill', Number(pit.dataset.step) === step ? '#ff8b7c' : '#fbedab');
    for (const dot of root.querySelectorAll('.dot')) dot.classList.toggle('now', Number(dot.dataset.step) === step);
  }

  function wake() {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = volumeInput.value / 100;
      master.connect(audio.destination);
      dust = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = dust.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - 0.5) * (Math.random() < 0.0004 ? 0.25 : 0.006);
    }
    audio.resume();
    if (crackle) return;
    crackle = audio.createBufferSource();
    crackle.buffer = dust;
    crackle.loop = true;
    crackle.connect(master);
    crackle.start();
  }

  function rest() {
    cancelAnimationFrame(frame);
    if (crackle) crackle.stop();
    crackle = null;
    step = -1;
    playing = scratching = false;
    update();
  }

  function sound(column) {
    const count = column.filter(Boolean).length, t = audio.currentTime;
    column.forEach((on, row) => {
      if (!on) return;
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.value = NOTES[row] * (fast ? 1.35 : 1);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3 / count, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      tone.connect(gain).connect(master);
      tone.start(t);
      tone.stop(t + 0.5);
    });
  }

  function turnTo(next) {
    angle = next;
    if (held || !calm.matches) disc.style.transform = `rotate(${angle}deg)`;
    const now = ((Math.round(angle * slots / 360) % slots) + slots) % slots;
    if (now === step) return;
    step = now;
    update();
    if (columns[step]) sound(columns[step]);
  }

  function play() {
    if (playing) return rest();
    if (!letters) return;
    wake();
    playing = true;
    end = (Math.floor(angle / 360) + 1) * 360;
    turnTo(angle);
    update();
    let last = performance.now();
    frame = requestAnimationFrame(function spin(now) {
      const passed = Math.min(Math.max(now - last, 0), 50);
      last = now;
      if (!held) {
        const next = angle + passed * 360 / slots / (fast ? 111 : 150);
        if (next >= end) {
          turnTo(end - 0.01);
          angle = 0;
          return rest();
        }
        turnTo(next);
      }
      frame = requestAnimationFrame(spin);
    });
  }

  function pointAt(e) {
    const r = discButton.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
  }

  function letGo() {
    if (!held) return;
    held = false;
    end = (Math.floor(angle / 360) + 1) * 360;
    if (!playing) return rest();
    scratching = false;
    update();
  }

  discButton.addEventListener('pointerdown', (e) => {
    dragged = 0;
    if (!letters) return;
    discButton.setPointerCapture(e.pointerId);
    from = pointAt(e);
    held = true;
  });
  discButton.addEventListener('pointermove', (e) => {
    if (!held) return;
    const to = pointAt(e), by = ((to - from + 540) % 360) - 180;
    from = to;
    dragged += Math.abs(by);
    if (dragged < 4) return;
    if (!scratching) {
      wake();
      scratching = true;
      update();
    }
    turnTo(angle + by);
  });
  discButton.addEventListener('pointerup', letGo);
  discButton.addEventListener('pointercancel', letGo);
  discButton.addEventListener('click', () => {
    const scratched = dragged >= 4;
    dragged = 0;
    if (!scratched) play();
  });

  $('.key-play').addEventListener('click', play);
  $('.key-speed').addEventListener('click', (e) => {
    fast = !fast;
    $('.rpm').textContent = (fast ? 45 : 33) + ' rpm';
    e.currentTarget.classList.toggle('fast', fast);
    e.currentTarget.setAttribute('aria-label', fast ? 'Speed 45 rpm, switch to 33' : 'Speed 33 rpm, switch to 45');
  });
  nameInput.addEventListener('input', () => {
    angle = 0;
    disc.style.transform = '';
    press();
    rest();
  });
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) play();
  });

  function setVolume() {
    $('.volume-value').textContent = volumeInput.value;
    $('.knob-mark').setAttribute('transform', `rotate(${volumeInput.value * 2.7 - 135} 23 23)`);
    if (master) master.gain.value = volumeInput.value / 100;
  }
  volumeInput.addEventListener('input', setVolume);

  press();
  update();
  setVolume();
  root.hidden = false;
})();
