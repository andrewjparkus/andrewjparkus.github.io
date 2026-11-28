// Orthographic projection of an oblate spheroid, rotated on the page.
// The two radii are labeled a (equatorial) and c (polar).
const canvas = document.getElementById('surface');
const field = document.getElementById('flattening');
const output = document.getElementById('value');
const ctx = canvas.getContext('2d');
const turn = 2 * Math.PI;
const elevation = 0.36;
const scale = 124;
const polarTilt = -0.29;

function draw() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const zoom = Math.min(canvas.width / 390, canvas.height / 245);
  ctx.setTransform(zoom, 0, 0, zoom, canvas.width / 2, canvas.height / 2 + 4 * zoom);
  ctx.rotate(polarTilt);
  const flat = Number(field.value);
  const ratio = 1 - flat;
  const se = Math.sin(elevation), ce = Math.cos(elevation);
  const extent = Math.hypot(se, ratio * ce);
  const polarY = -ratio * ce * scale;

  ctx.strokeStyle = '#6e8f9b';
  ctx.lineWidth = 0.9;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(0, polarY - 23);
  ctx.lineTo(0, -polarY + 19);
  ctx.stroke();
  ctx.setLineDash([]);

  const shade = ctx.createLinearGradient(-80, -90, 72, 100);
  shade.addColorStop(0, '#eaf5f5');
  shade.addColorStop(0.48, '#c7dde2');
  shade.addColorStop(1, '#86a9b7');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale, scale * extent, 0, 0, turn);
  ctx.fill();

  function trace(sample, start, end, count) {
    ctx.beginPath();
    let previousVisible = false;
    for (let i = 0; i <= count; i++) {
      const [lat, lon] = sample(start + (end - start) * i / count);
      const xy = Math.cos(lat), z = Math.sin(lat);
      const towardViewer = xy * Math.sin(lon) * ce + z / ratio * se;
      const x = scale * xy * Math.cos(lon);
      const y = scale * (xy * Math.sin(lon) * se - ratio * z * ce);
      if (towardViewer >= 0) {
        if (previousVisible) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      previousVisible = towardViewer >= 0;
    }
    ctx.stroke();
  }

  // Latitude lines follow the model surface. A second, lighter grid shows longitude.
  ctx.strokeStyle = '#426f7e99';
  ctx.lineWidth = 0.75;
  for (let deg = -87; deg < 90; deg += 3) {
    trace(lon => [deg * Math.PI / 180, lon], 0, turn, 320);
  }
  ctx.strokeStyle = '#567c8980';
  ctx.lineWidth = 0.55;
  for (let lon = 0; lon < turn; lon += Math.PI / 12) {
    trace(lat => [lat, lon], -Math.PI / 2, Math.PI / 2, 112);
  }
  ctx.strokeStyle = '#26546a';
  ctx.lineWidth = 1.35;
  trace(lon => [0, lon], 0, turn, 320);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale, scale * extent, 0, 0, turn);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(scale, 0); ctx.lineTo(scale + 16, 0);
  ctx.moveTo(0, polarY); ctx.lineTo(0, polarY - 22);
  ctx.stroke();
  ctx.fillStyle = '#234b5b';
  ctx.font = 'italic 15px Georgia';
  ctx.fillText('a', scale + 20, 5);
  ctx.fillText('c', 5, polarY - 13);
  output.value = flat.toFixed(2);
  canvas.setAttribute('aria-label', 'Oblate spheroid with polar radius ' + ratio.toFixed(2) + ' times its equatorial radius.');
}

if (ctx) {
  document.querySelector('.controls').hidden = false;
  field.addEventListener('input', draw);
  new ResizeObserver(draw).observe(canvas);
  draw();
}
