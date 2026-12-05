// ===== Simple canvas line charts =====
const Charts = {
  css(v) { return getComputedStyle(document.body).getPropertyValue(v).trim(); },

  // series: [{name, color, data:[numbers|null]}]; all series end at "now"
  line(cv, series, o = {}) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 200;
    cv.width = w * dpr; cv.height = h * dpr;
    const x = cv.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, w, h);
    const ink = this.css('--muted'), line = this.css('--line');
    x.font = `11px ${this.css('--fm') || 'monospace'}`;
    const pad = { l: 58, r: 10, t: 10, b: 22 };
    const n = Math.max(0, ...series.map(s => s.data.length));
    let vals = [];
    series.forEach(s => s.data.forEach(v => { if (v != null && isFinite(v)) vals.push(v); }));
    if (n < 2 || !vals.length) { x.fillStyle = ink; x.fillText('Chart fills in as the months go by…', pad.l, h / 2); return; }
    let mn = o.min != null ? o.min : Math.min(...vals), mx = o.max != null ? o.max : Math.max(...vals);
    if (o.zero) mn = Math.min(mn, 0);
    if (mx - mn < 1e-9) { mx += 1; if (o.min == null) mn -= 1; }
    const fmt = o.fmt || (v => num(v));
    const X = i => pad.l + i / (n - 1) * (w - pad.l - pad.r);
    const Y = v => pad.t + (1 - (v - mn) / (mx - mn)) * (h - pad.t - pad.b);
    // grid
    x.strokeStyle = line; x.lineWidth = 1; x.fillStyle = ink; x.textAlign = 'right';
    for (let g = 0; g <= 4; g++) {
      const v = mn + (mx - mn) * g / 4, y = Y(v);
      x.beginPath(); x.moveTo(pad.l, y); x.lineTo(w - pad.r, y); x.stroke();
      x.fillText(fmt(v), pad.l - 6, y + 4);
    }
    if (o.zero && mn < 0) { x.strokeStyle = ink; x.beginPath(); x.moveTo(pad.l, Y(0)); x.lineTo(w - pad.r, Y(0)); x.stroke(); }
    // x labels
    const labels = o.labels || [];
    x.textAlign = 'left'; if (labels.length) x.fillText(labels[Math.max(0, labels.length - n)] || '', pad.l, h - 5);
    x.textAlign = 'right'; if (labels.length) x.fillText(labels[labels.length - 1] || '', w - pad.r, h - 5);
    // lines
    series.forEach(s => {
      const off = n - s.data.length;
      x.strokeStyle = s.color; x.lineWidth = s.width || 2; x.lineJoin = 'round';
      x.beginPath(); let pen = false;
      s.data.forEach((v, i) => {
        if (v == null || !isFinite(v)) { pen = false; return; }
        const px = X(i + off), py = Y(v);
        if (pen) x.lineTo(px, py); else { x.moveTo(px, py); pen = true; }
      });
      x.stroke();
      if (s.fill) {
        const last = s.data.length - 1;
        x.lineTo(X(last + off), Y(Math.max(mn, 0))); x.lineTo(X(off), Y(Math.max(mn, 0))); x.closePath();
        x.globalAlpha = 0.12; x.fillStyle = s.color; x.fill(); x.globalAlpha = 1;
      }
    });
  },

  legend(series) {
    return `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  },
};
