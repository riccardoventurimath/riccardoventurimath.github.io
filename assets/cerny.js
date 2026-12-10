// Animated Černý automaton C_n.
// States 0..n-1. Letter a: i -> i+1 (mod n). Letter b: n-1 -> 0, every other state fixed.
// Shortest reset word: (b a^{n-1})^{n-2} b, of length (n-1)^2.

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const GOLD = '#e0b44c', TEXT = '#e7e3d8', DIM = '#6d7080', LINE = '#3a3f4c', BG = '#14161c';
  const TOKEN_COLORS = ['#e0b44c', '#6fc2b0', '#d98a6a', '#9d8fe0', '#7fb4e6', '#d6799f', '#a6c46a', '#c9c3b4'];

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function resetWord(n) {
    let w = '';
    for (let i = 0; i < n - 2; i++) w += 'b' + 'a'.repeat(n - 1);
    return w + 'b';
  }

  function act(n, q, letter) {
    if (letter === 'a') return (q + 1) % n;
    return q === n - 1 ? 0 : q;
  }

  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  class CernyPlayer {
    constructor(svg, opts) {
      this.svg = svg;
      this.opts = Object.assign({ n: 4, mini: false, speed: 650, onUpdate: null, loop: false }, opts || {});
      this.busy = false;
      this.playing = false;
      this.build(this.opts.n);
    }

    build(n) {
      this.n = n;
      this.svg.innerHTML = '';
      const mini = this.opts.mini;
      const W = 400, H = 400, cx = 200, cy = 200;
      const R = mini ? 135 : 130;
      const r = mini ? 22 : (n > 6 ? 20 : 24);
      this.r = r;
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const defs = el('defs', {}, this.svg);
      const mk = (id, color) => {
        const m = el('marker', { id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
        el('path', { d: 'M1 1 L9 5 L1 9', fill: 'none', stroke: color, 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m);
      };
      const uid = Math.random().toString(36).slice(2, 7);
      this.mA = 'ma' + uid; this.mB = 'mb' + uid;
      mk(this.mA, '#8b8e9c'); mk(this.mB, GOLD);

      // positions: state 0 at the top, clockwise
      this.pos = [];
      for (let i = 0; i < n; i++) {
        const th = -Math.PI / 2 + (2 * Math.PI * i) / n;
        this.pos.push([cx + R * Math.cos(th), cy + R * Math.sin(th)]);
      }

      const gEdges = el('g', {}, this.svg);
      this.paths = {};
      // a-edges: arcs on the outer circle
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [x1, y1] = this.pos[i], [x2, y2] = this.pos[j];
        const t1 = -Math.PI / 2 + (2 * Math.PI * i) / n, t2 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / n;
        const da = (r + 4) / R;
        const sx = cx + R * Math.cos(t1 + da), sy = cy + R * Math.sin(t1 + da);
        const ex = cx + R * Math.cos(t2 - da), ey = cy + R * Math.sin(t2 - da);
        const vis = el('path', { d: `M${sx} ${sy} A${R} ${R} 0 0 1 ${ex} ${ey}`, fill: 'none', stroke: '#8b8e9c', 'stroke-width': '1.4', 'marker-end': `url(#${this.mA})` }, gEdges);
        this.paths['a' + i] = el('path', { d: `M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`, fill: 'none', stroke: 'none' }, gEdges);
        if (!mini) {
          const tm = (t1 + t2) / 2;
          el('text', { x: cx + (R + 18) * Math.cos(tm), y: cy + (R + 18) * Math.sin(tm) + 5, fill: DIM, 'font-family': 'IBM Plex Mono, monospace', 'font-size': '14', 'text-anchor': 'middle' }, gEdges).textContent = 'a';
        }
      }
      // b-edge: n-1 -> 0, a chord bent towards the centre
      {
        const [x1, y1] = this.pos[n - 1], [x2, y2] = this.pos[0];
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const qx = mx + (cx - mx) * 0.75, qy = my + (cy - my) * 0.75;
        const shorten = (ax, ay, bx, by, d) => { const L = Math.hypot(bx - ax, by - ay); return [ax + (bx - ax) * d / L, ay + (by - ay) * d / L]; };
        const [sx, sy] = shorten(x1, y1, qx, qy, r + 4), [ex, ey] = shorten(x2, y2, qx, qy, r + 4);
        el('path', { d: `M${sx} ${sy} Q${qx} ${qy} ${ex} ${ey}`, fill: 'none', stroke: GOLD, 'stroke-width': '1.6', 'marker-end': `url(#${this.mB})` }, gEdges);
        this.paths['b' + (n - 1)] = el('path', { d: `M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}`, fill: 'none', stroke: 'none' }, gEdges);
        if (!mini) {
          el('text', { x: qx + (qx > mx ? 14 : -14) * 0 , y: qy + 18, fill: GOLD, 'font-family': 'IBM Plex Mono, monospace', 'font-size': '14', 'text-anchor': 'middle' }, gEdges).textContent = 'b';
        }
      }
      // b-loops on the other states, pointing outwards
      for (let i = 0; i < n - 1; i++) {
        const [x, y] = this.pos[i];
        const th = -Math.PI / 2 + (2 * Math.PI * i) / n;
        const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
        const L = r + (mini ? 22 : 26), s = 0.55;
        const p1 = [x + r * (ux * Math.cos(s) + vx * Math.sin(s)), y + r * (uy * Math.cos(s) + vy * Math.sin(s))];
        const p2 = [x + r * (ux * Math.cos(-s) + vx * Math.sin(-s)), y + r * (uy * Math.cos(-s) + vy * Math.sin(-s))];
        const c1 = [x + L * ux + 18 * vx, y + L * uy + 18 * vy], c2 = [x + L * ux - 18 * vx, y + L * uy - 18 * vy];
        el('path', { d: `M${p1[0]} ${p1[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`, fill: 'none', stroke: 'rgba(224,180,76,0.55)', 'stroke-width': '1.2', 'marker-end': `url(#${this.mB})` }, gEdges);
        this.paths['b' + i] = el('path', { d: `M${x} ${y} C${x + (L + 10) * ux + 26 * vx} ${y + (L + 10) * uy + 26 * vy} ${x + (L + 10) * ux - 26 * vx} ${y + (L + 10) * uy - 26 * vy} ${x} ${y}`, fill: 'none', stroke: 'none' }, gEdges);
        if (!mini) {
          el('text', { x: x + (L + 14) * ux, y: y + (L + 14) * uy + 5, fill: 'rgba(224,180,76,0.75)', 'font-family': 'IBM Plex Mono, monospace', 'font-size': '13', 'text-anchor': 'middle' }, gEdges).textContent = 'b';
        }
      }

      // states
      const gStates = el('g', {}, this.svg);
      this.stateEls = [];
      for (let i = 0; i < n; i++) {
        const [x, y] = this.pos[i];
        const c = el('circle', { cx: x, cy: y, r, fill: BG, stroke: LINE, 'stroke-width': '1.5' }, gStates);
        c.style.transition = 'fill .35s, stroke .35s';
        let label = null;
        if (!mini) {
          label = el('text', { x, y: y + 5, fill: DIM, 'font-family': 'IBM Plex Mono, monospace', 'font-size': '14', 'text-anchor': 'middle' }, gStates);
          label.textContent = String(i);
          label.style.transition = 'fill .35s';
        }
        this.stateEls.push({ c, label });
      }

      // tokens: one per starting state
      const gTok = el('g', {}, this.svg);
      this.tokens = [];
      for (let i = 0; i < n; i++) {
        const t = el('circle', { r: mini ? 6 : 7, fill: TOKEN_COLORS[i % TOKEN_COLORS.length], stroke: BG, 'stroke-width': '2' }, gTok);
        this.tokens.push({ q: i, el: t });
      }
      this.reset();
    }

    occupied() { return [...new Set(this.tokens.map(t => t.q))].sort((x, y) => x - y); }

    layoutTokens() {
      // tokens sharing a state are fanned out slightly so merging is visible
      const groups = {};
      this.tokens.forEach(t => (groups[t.q] = groups[t.q] || []).push(t));
      for (const q in groups) {
        const g = groups[q], [x, y] = this.pos[q];
        g.forEach((t, k) => {
          const off = g.length === 1 ? [0, 0] : [Math.cos(2 * Math.PI * k / g.length) * 9, Math.sin(2 * Math.PI * k / g.length) * 9];
          t.el.setAttribute('cx', x + off[0]); t.el.setAttribute('cy', y + off[1]);
        });
      }
    }

    paintStates() {
      const occ = new Set(this.occupied());
      this.stateEls.forEach((s, i) => {
        const on = occ.has(i);
        s.c.setAttribute('fill', on ? 'rgba(224,180,76,0.16)' : BG);
        s.c.setAttribute('stroke', on ? GOLD : LINE);
        if (s.label) s.label.setAttribute('fill', on ? TEXT : DIM);
      });
    }

    reset() {
      this.stop();
      this.tokens.forEach((t, i) => (t.q = i));
      this.history = '';
      this.layoutTokens();
      this.paintStates();
      this.emit();
    }

    emit() { if (this.opts.onUpdate) this.opts.onUpdate(this); }

    apply(letter) {
      if (this.busy) return Promise.resolve();
      this.busy = true;
      const moves = this.tokens.map(t => ({ t, from: t.q, to: act(this.n, t.q, letter), path: this.paths[letter + t.q] }));
      const dur = this.opts.speed;
      return new Promise(res => {
        const t0 = performance.now();
        const frame = now => {
          const u = Math.min(1, (now - t0) / dur), e = ease(u);
          moves.forEach(m => {
            const L = m.path.getTotalLength();
            const p = m.path.getPointAtLength(e * L);
            m.t.el.setAttribute('cx', p.x); m.t.el.setAttribute('cy', p.y);
          });
          if (u < 1) requestAnimationFrame(frame);
          else {
            moves.forEach(m => (m.t.q = m.to));
            this.history += letter;
            this.layoutTokens();
            this.paintStates();
            this.busy = false;
            this.emit();
            res();
          }
        };
        requestAnimationFrame(frame);
      });
    }

    async play() {
      if (this.playing) return;
      if (this.history.length) this.reset();
      this.playing = true;
      this.emit();
      const w = resetWord(this.n);
      do {
        for (let i = 0; i < w.length && this.playing; i++) {
          await this.apply(w[i]);
          await new Promise(r => setTimeout(r, this.opts.mini ? 120 : 160));
        }
        if (this.playing && this.opts.loop) {
          await new Promise(r => setTimeout(r, 1400));
          if (this.playing) { this.tokens.forEach((t, i) => (t.q = i)); this.history = ''; this.layoutTokens(); this.paintStates(); this.emit(); await new Promise(r => setTimeout(r, 700)); }
        }
      } while (this.playing && this.opts.loop);
      this.playing = false;
      this.emit();
    }

    stop() { this.playing = false; }
  }

  window.CernyPlayer = CernyPlayer;
  window.cernyResetWord = resetWord;
})();
