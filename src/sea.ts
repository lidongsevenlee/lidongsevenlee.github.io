export function smoothStep(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Cloud silhouettes share a light rim and a second, shaded layer.
const cloud = new Path2D(`
  M0 57 Q2 52 29 51 Q36 38 55 41 C58 25 75 19 89 25
  C107 -8 157 -5 167 32 Q190 25 199 44 Q222 42 225 52
  Q260 54 260 58 C224 61 23 62 0 57 Z`);
const shade = new Path2D(`
  M0 57 Q2 52 29 51 Q36 38 55 41 Q68 33 80 40
  Q93 28 107 37 C125 15 162 17 168 40 Q185 32 199 46
  Q218 44 225 52 Q260 54 260 58 C224 61 23 62 0 57 Z`);
const glint = new Path2D("M0 -1 Q.06 -.09 .76 0 Q.06 .09 0 1 Q-.06 .09 -.76 0 Q-.06 -.09 0 -1");

export function createSea(
  ctx: CanvasRenderingContext2D, width: number, height: number, horizon: number,
) {
  const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3_000_000 / (width * height)));
  ctx.canvas.width = Math.round(width * ratio);
  ctx.canvas.height = Math.round(height * ratio);
  ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height);
  ctx.lineCap = "round";
  const depth = height - horizon;
  const scale = Math.max(0.35, Math.min(1.3, width / 860, horizon / 300));
  const mobile = width <= 740;

  // Keep the sky and the water registered as the animation reverses.
  let seed = 17;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lights = Array.from({ length: Math.ceil(width / 28) }, (_, i) => ({
    x: width * random(), y: random(), phase: random() * Math.PI * 2,
    radius: i % 4 ? 1 + random() : 4 + random() * 5,
  }));

  function sparkle(x: number, y: number, radius: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.fill(glint);
    ctx.restore();
  }

  function dash(x: number, y: number, length: number, weight: number) {
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(x - length / 2, y);
    ctx.lineTo(x + length / 2, y);
    ctx.stroke();
  }

  return (x: number, y: number, size: number, time: number, nightProgress: number) => {
    const dusk = smoothStep(0.22, 0.83, nightProgress);
    const color = (day: number, night: number) => {
      const channel = (shift: number) => ((day >> shift) & 255) * (1 - dusk) + ((night >> shift) & 255) * dusk;
      return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
    };

    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, color(0x83d4f7, 0x192452));
    sky.addColorStop(0.64, color(0xffe6c8, 0x454484));
    sky.addColorStop(0.88, color(0xffc797, 0x935d91));
    sky.addColorStop(1, color(0xffedbc, 0xffb182));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, horizon);

    ctx.fillStyle = "#fff7d2";
    for (const light of lights) {
      const pulse = 0.78 + 0.22 * Math.sin(time * 6 + light.phase);
      ctx.globalAlpha = dusk * pulse * (1 - light.y * 0.55);
      const top = light.y * horizon * 0.78;
      if (light.radius > 3) sparkle(light.x, top, light.radius * pulse);
      else {
        ctx.beginPath();
        ctx.arc(light.x, top, light.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 1.6);
    glow.addColorStop(0, "#ffb75a80");
    glow.addColorStop(1, "#ff995700");
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.fillRect(x - size * 1.6, y - size * 1.6, size * 3.2, size * 3.2);
    ctx.fillStyle = "#ffdc87";
    ctx.globalAlpha = 0.12;
    for (const radius of [1.13, 0.81, 0.56]) {
      ctx.beginPath();
      ctx.arc(x, y, size * radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const rim = color(0xfffef0, 0xfaa9ae);
    const shadow = color(0xffe0bf, 0x786397);
    function drawCloud(left: number, bottom: number, stretch: number, rise: number, opacity: number) {
      const drift = (time - 0.5) * 32 * rise;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(width * left + drift, horizon * bottom);
      ctx.scale(scale * stretch, scale * rise);
      ctx.translate(-130, -60);
      ctx.fillStyle = rim;
      ctx.fill(cloud);
      ctx.fillStyle = shadow;
      ctx.fill(shade);
      ctx.strokeStyle = rim;
      dash(83, 67, 77, 3);
      dash(141, 67, 15, 3);
      ctx.restore();
    }
    drawCloud(0.025, mobile ? 0.21 : 0.31, 1.25, 0.83, 0.56);
    drawCloud(mobile ? 0.65 : 0.41, 0.21, -0.65, 0.54, 0.5);
    drawCloud(0.99, 0.49, -1.45, 1.52, 0.62);
    drawCloud(0.16, 0.985, -1.1, 0.42, 0.66);
    drawCloud(-0.035, 1, 1.6, 1.58, 0.94);
    drawCloud(0.85, 0.97, 0.95, 0.4, 0.58);
    drawCloud(1, 1, -1.45, 1.28, 0.86);

    // Two curved brush strokes for each wing pair.
    ctx.strokeStyle = color(0x526b88, 0xffefcf);
    ctx.globalAlpha = 0.8;
    for (const [dx, dy, span] of [[-30, 7, 9], [0, -5, 13], [23, -23, 6]]) {
      const cx = width * (mobile ? 0.27 : 0.46) + (dx + time * 38) * scale;
      const cy = horizon * (mobile ? 0.64 : 0.7) + (dy - time * 12) * scale;
      const wing = span * scale;
      const lift = wing * (0.32 + 0.22 * Math.sin(time * 8 + dx));
      ctx.lineWidth = Math.max(1.5, wing * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx - wing, cy - lift);
      ctx.quadraticCurveTo(cx - wing * 0.38, cy - wing * 0.5, cx, cy);
      ctx.quadraticCurveTo(cx + wing * 0.33, cy - wing * 0.54, cx + wing, cy - lift * 1.35);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = color(0xffebb0, 0xffb791);
    ctx.fillRect(0, horizon, width, depth);

    function swell(offset: number, amplitude: number, fill: string) {
      const step = (62 + amplitude * 7) * scale;
      const phase = offset + time * 2.8;
      const base = horizon + offset;
      ctx.fillStyle = fill;
      ctx.beginPath();
      let crest = base + amplitude * Math.sin(phase);
      ctx.moveTo(0, crest);
      for (let i = 1; (i - 1) * step < width; i++) {
        const next = base + amplitude * Math.sin(i * 1.7 + phase);
        ctx.bezierCurveTo((i - 0.6) * step, crest, (i - 0.4) * step, next, i * step, next);
        crest = next;
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.fill();
    }
    swell(4, 2, color(0xade7e3, 0x78669d));
    swell(20, 6, color(0x7dd7de, 0x4c5189));
    swell(49, 10, color(0x65bfdb, 0x343e79));
    swell(97, 15, color(0x56abcf, 0x283464));
    swell(177, 21, color(0x519bc1, 0x1a224c));

    ctx.fillStyle = ctx.strokeStyle = "#fff9dc";
    for (const [i, light] of lights.entries()) {
      const sway = Math.sin(light.phase + time * 5);
      const cx = light.x + sway * 6;
      const cy = horizon + 9 + light.y ** 2 * depth;
      ctx.globalAlpha = (0.53 - light.y * 0.38) * (0.8 + sway * 0.2);
      if (i % 5 === 0) sparkle(cx, cy, 6 + sway * 3);
      else dash(cx, cy, (15 + light.y * 42) * scale, 2 + light.y * 2);
    }

    const sunlight = smoothStep(-0.48, 0.3, (horizon - y) / size);
    for (let i = 0; i < 10; i++) {
      const sway = Math.sin(i * 2.4 + time * 5);
      const spread = size * (0.35 + i * 0.055);
      const cx = x + spread * sway * 0.37;
      const cy = horizon + (2 + i * 6 + i * i * 0.88) * Math.min(1, depth / 155);
      ctx.globalAlpha = sunlight * (0.92 - i * 0.087);
      dash(cx, cy, spread * (1 + 0.42 * Math.cos(i * 4 + time * 4)), 3 + i * 0.52);
      dash(cx - spread * 0.9, cy, spread * 0.18, 3);
    }
    ctx.globalAlpha = 1;
  };
}
