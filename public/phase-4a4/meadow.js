const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  c = canvas.getContext("2d");
const art = {},
  pi = Math.PI,
  { sin, cos, abs } = Math,
  clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
let t = 0,
  paused = false,
  mode = "calm",
  changed = 0,
  prev = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
// World coordinates use feet as origins. Hide targets are behind the next layer.
const animals = [
  ["firefly_deer", 415, 532, -160, 0.88, 275, 1.0, 3.35],
  ["moss_dragon", 784, 576, 1010, 0.75, 185, 0.84, 1.7],
  ["pond_frog", 1290, 674, 1220, 0.47, 164, 0.25, 0.72],
  ["leaf_fox", 487, 729, 135, 0.83, 177, 0.61, 2.22],
  ["cloud_bunny", 964, 792, 1480, 0.64, 185, 0.15, 2.05],
  ["sky_chirper", 885, 291, 1740, 0.51, 199, 0.35, 2.9],
].map(([id, x, y, home, k, base, delay, duration], i) => ({
  id,
  x,
  y,
  home,
  k: k * [0.78, 0.8, 0.88, 0.8, 0.81, 0.88][i],
  base,
  delay,
  duration,
  i,
  p: 0,
  dir: i === 1 || i === 4 ? -1 : 1,
  step: 0,
  offset: 0,
}));
function ellipse(x, y, w, h, color, stroke = false) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, pi * 2);
  if (stroke) {
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function prop(id, x, y, w, lean = 0) {
  const im = art[id],
    h = (w * im.height) / im.width;
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.drawImage(im, -w / 2, -h, w, h);
  c.restore();
}
// Separate moving joints from the painted torso using local clipping paths.
function part(im, path, x = 0, y = 0, angle = 0, sx = 1, sy = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(sx, sy);
  c.translate(-x, -y);
  if (path) c.clip(new Path2D(path));
  c.drawImage(im, 0, 0);
  c.restore();
}
function limb(x, y, kx, ky, fx, fy, w, color, tip) {
  c.lineCap = "round";
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(kx, ky);
  c.stroke();
  c.lineWidth = w * 0.65;
  c.beginPath();
  c.moveTo(kx, ky);
  c.lineTo(fx, fy);
  c.stroke();
  c.lineWidth = w * 0.54;
  c.strokeStyle = tip;
  c.beginPath();
  c.moveTo(fx, fy);
  c.lineTo(fx + w * 0.37, fy + 1);
  c.stroke();
}
function quadruped(a, im, breath, alert) {
  const deer = a.i === 0,
    dragon = a.i === 1;
  let cycle = a.step * 2 * pi,
    weight = a.motion;
  const legs = deer
    ? [
        [68, 188],
        [156, 197],
        [59, 185],
        [150, 193],
      ]
    : dragon
      ? [
          [134, 145],
          [208, 148],
          [118, 145],
          [189, 148],
        ]
      : [
          [134, 133],
          [223, 126],
          [116, 133],
          [205, 128],
        ];
  function pair(j) {
    for (let l = j; l < j + 2; l++) {
      let [x, y] = legs[l],
        hind = l % 2 === 0,
        u = (a.step + (l === 1 || l === 2 ? 0.5 : 0)) % 1;
      let sweep = (u < 0.5 ? 0.5 - 2 * u : 2 * u - 1.5) * a.stride * weight,
        lift = Math.max(0, -sin(u * 2 * pi)) * weight;
      let foot = x + sweep + (hind ? -8 : 5),
        floor = a.base - 4 - lift * (deer ? 21 : 13);
      let tint = deer
        ? ["#b98150", "#dfa763"]
        : dragon
          ? ["#818c48", "#a6ae61"]
          : ["#ad5b2a", "#da7e37"];
      limb(
        x,
        y,
        (x + foot) / 2 + (hind ? -10 : 3) + lift * 8,
        (y + floor) / 2,
        foot,
        floor,
        deer ? 13 : 18,
        tint[j / 2],
        dragon ? "#757b3d" : "#805331",
      );
    }
  }
  pair(0);
  c.save();
  c.translate(0, -abs(sin(cycle)) * weight * 3 - breath);
  if (deer) {
    part(im, "M0 0H260V215L196 214L175 198L159 210L84 203L56 213L0 213Z");
    for (let n = 0; n < 4; n++)
      ellipse(
        117 + n * 26,
        42 + sin(t + n * 2) * 13,
        2.4,
        2.4,
        "rgba(255,249,169," + (0.55 + 0.4 * sin(3 * t + n)) + ")",
      );
  } else if (dragon) {
    part(
      im,
      "M0 95L113 98L166 117L198 73L217 10H320V159L217 159L185 165L158 161L110 162L94 200H0Z",
    );
    part(
      im,
      "M35 0H183L188 121L109 114L35 97Z",
      165,
      111,
      0.09 * sin(t * 3) + alert * 0.29,
    );
  } else {
    part(
      im,
      "M0 60H110L135 99L100 200H0Z",
      114,
      110,
      0.15 * sin(t * 2.4 + (a.phase || 0)) + 0.13 * alert,
    );
    part(im, "M102 0H320V151L230 150L194 141L137 149L100 145Z");
  }
  c.restore();
  pair(2);
}
// Each creature listens once. A quiet room cancels the cue immediately.
function listen(a, x, y) {
  if (mode !== "noise" || a.p > 0 || reduced.matches) return;
  const u = (t - changed - a.delay) / 0.83;
  if (u <= 0 || u >= 1) return;
  const level = ease(u * 6) * ease((1 - u) * 5);
  const size = level * (1 + 0.14 * sin(pi * clamp(u * 3)));
  c.save();
  c.translate(x, y - 5 * sin(pi * u));
  c.scale(size, size);
  c.rotate(0.13 * sin(pi * u * 2));
  c.fillStyle = "#fffcdf";
  c.strokeStyle = "#ae642e";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 19, 0, pi * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#b15120";
  c.beginPath();
  c.roundRect(-3.3, -12, 6.6, 15, 3);
  c.fill();
  ellipse(0, 9, 3.4, 3.4, "#b15120");
  // Paired leaves echo the meadow instead of an alarm light.
  c.rotate(-0.48);
  ellipse(6, -20, 8, 4, "#417747");
  c.rotate(0.93);
  ellipse(-6, -20, 7, 4, "#80a83c");
  c.restore();
}
// Sample the trees once per visit. The centre of the valley stays clear.
function makeGrove() {
  const layer = document.createElement("canvas");
  layer.width = 1600;
  layer.height = 530;
  const g = layer.getContext("2d"),
    rand = Math.random;
  for (const [x, y, h, w] of [
    [339, 432, 44, 1.2],
    [588, 416, 29, 0.74],
    [1070, 425, 36, 1.25],
    [1310, 457, 71, 0.76],
    [1402, 451, 45, 1.15],
    [1532, 420, 28, 0.69],
  ]) {
    g.save();
    g.translate(x + rand() * 34 - 17, y + rand() * 7);
    g.scale((w * h) / 60, (h * (0.9 + 0.2 * rand())) / 60);
    g.fillStyle = "#83954755";
    g.beginPath();
    g.ellipse(7, 0, 27, 2.2, 0, 0, pi * 2);
    g.fill();
    // Tapered trunk, forked boughs and separate sprays of sunlit leaves.
    const lean = rand() * 5 - 2.5;
    g.transform(1, 0, lean / 60, 1, 0, 0);
    g.fillStyle = "#704628";
    g.fill(new Path2D("M-4 0 Q-1 -1 -2 -14 L0 -34 Q1 -8 2 -3 L4 0Z"));
    g.lineCap = "round";
    const fans = [
      [-26, -29, 10],
      [25, -30, 11],
      [-11, -34, 9],
      [12, -38, 9],
      [-18, -44, 9],
      [0, -51, 12],
      [14, -48, 7],
    ];
    for (const fan of fans) {
      fan[0] += rand() * 4 - 2;
      fan[1] += rand() * 4 - 2;
      const [tx, ty, r] = fan;
      g.strokeStyle = "#694521";
      g.lineWidth = 1.45;
      g.beginPath();
      g.moveTo(0, -12);
      g.quadraticCurveTo(tx * 0.26, -21, tx, ty);
      g.stroke();
      g.lineWidth = 0.82;
      for (let j of [-1, 1]) {
        g.beginPath();
        g.moveTo(tx * 0.595, ty * 0.49 - 10);
        g.lineTo(tx + j * r * 0.67, ty - 1);
        g.stroke();
      }
    }
    for (const [tx, ty, r] of fans) {
      for (const [dy, color] of [
        [2, "#477520"],
        [0, "#76a420"],
        [-2, "#a3c51a"],
        [-4, "#d3e333"],
      ]) {
        g.fillStyle = color;
        for (let j = 0; j < 24; j++) {
          const dx = (rand() * 2 - 1) * (1 + dy * 0.055);
          g.beginPath();
          g.ellipse(
            tx + dx * r,
            ty + dy + dx * dx * 3 - rand() * 3,
            1.6 + rand() * 1.9,
            1.2 + rand() * 1.65,
            rand() * 1.5 - 0.75,
            0,
            pi * 2,
          );
          g.fill();
        }
      }
    }
    g.restore();
  }
  return layer;
}
const grove = makeGrove();
function rustle(a) {
  if (reduced.matches || mode === "noise" || a.p < 0.78) return 0;
  return 0.038 * sin(t * 19) * sin(pi * clamp((1 - a.p) / 0.22));
}
function peek(a, x, y) {
  if (mode === "noise" || reduced.matches || a.p <= 0.91 || a.p >= 1) return;
  c.save();
  c.globalAlpha = sin((pi * (1 - a.p)) / 0.09);
  for (let side of [-1, 1]) {
    ellipse(x + side * 7, y, 5, 6, "#fff9da");
    ellipse(x + side * 7 + a.dir * 1.5, y, 2.8, 4, "#294533");
  }
  c.fillStyle = "#fffde4";
  c.font = "bold 28px Georgia";
  c.strokeStyle = "#567045";
  c.lineWidth = 4;
  c.strokeText("?", x - 7, y - 18);
  c.fillText("?", x - 7, y - 18);
  c.restore();
}
function detail(a, x, y) {
  if (reduced.matches) return;
  const { i, k, dir, p } = a;
  if (i === 2 && p > 0.56 && p < 0.99) {
    let u = (p - 0.56) / 0.43;
    for (let j = -3; j <= 3; j++)
      if (j)
        ellipse(
          1220 + j * 19 * u,
          627 - (42 + 14 * cos(j * 2)) * 4 * u * (1 - u),
          3,
          5 * (1 - u) + 1,
          "#e0ffff",
        );
  }
  if (mode === "noise" || p > 0) return;
  const cycle =
    (t + (a.phase || 0) - changed + (mode === "recover" ? 20 : 0)) % 32;
  c.save();
  c.translate(x + [68, 95, 0, 73, 54, 44][i] * k * dir, y - (a.base - 32) * k);
  if (i === 1 && cycle > 2 && cycle < 3.1) {
    const u = (cycle - 2) / 1.1;
    c.globalAlpha = 0.87 * (1 - u);
    for (let j = 0; j < 5; j++)
      ellipse(
        dir * (32 + u * 64 + cos(j * 4) * 13),
        16 - u * 43 + sin(j * 4) * 9,
        5 + 10 * u,
        5 + 10 * u,
        "#fff9dc",
      );
  }
  if (i === 3 && cycle > 3.2 && cycle < 4.9) {
    let u = (cycle - 3.2) / 1.7;
    c.globalAlpha = sin(pi * u);
    c.translate(0, -12 - u * 41);
    c.fillStyle = "#ee805f";
    c.fill(new Path2D("M0 10C-30 -10 -7 -19 0 -9C7 -19 30 -10 0 10"));
  }
  if (i === 0 && t < 1.9) {
    c.globalAlpha = sin((pi * t) / 1.9);
    c.fillStyle = "#fffade";
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(j * 22 - 22, -12 - 13 * sin(j + t));
      c.fill(new Path2D("M0 -12Q1 -1 8 0Q1 1 0 12Q-1 1 -8 0Q-1 -1 0 -12"));
      c.restore();
    }
  }
  c.restore();
}

function drawActor(a) {
  let { i, id, k, base, p } = a,
    im = art[id],
    s = t + i * 1.72 + (a.phase || 0),
    alert = a.alert;
  if (p >= 1) return;

  let x = a.pos,
    y = a.y,
    hop = 0,
    breath = sin(s * 2.4) * 1.6;
  if (i === 5) y += 39 * sin(s * 0.88) - p * (a.free ? 46 : 128);
  if (i === 4) {
    const phase = (a.pos - 964) / 86;
    const local = phase - Math.floor(phase);
    const jump = clamp((local - 0.12) / 0.76);
    x += 86 * (jump - local) * a.motion;
    hop = 4 * jump * (1 - jump) * 49 * a.motion;
  }
  if (i === 2) {
    hop = sin(pi * clamp(p * 1.55)) * 75;
    y -= p * 50;
  }
  if (!a.free && i === 1) y += p * 34;
  if (!a.free && (i === 3 || i === 4)) y += p * 20;
  if (i !== 5 && i !== 2)
    ellipse(
      x,
      y,
      k * im.width * 0.335 * (1 - hop / 155),
      k * 9,
      "rgba(73,79,30," + 0.21 * (1 - p) + ")",
    );
  c.save();
  if (i === 2) {
    c.beginPath();
    c.rect(0, 0, 1600, 674 - 50 * p);
    c.clip();
  }
  detail(a, x, y - hop);
  listen(
    a,
    x + [72, 82, 0, 80, 55, 42][i] * k * a.dir,
    y - hop - (base - 32) * k - 38,
  );
  c.translate(x, y - hop);
  c.scale(k * a.dir, k);
  if (!a.free && i === 1) c.scale(1, 1 - 0.34 * ease((p - 0.58) / 0.42));
  c.translate(-im.width / 2, -base);
  if (i === 2) {
    // Leave the sunning rock on the bank when the frog dives.
    c.translate(0, 150 * p ** 4);
    part(
      im,
      "M0 0H270V154L179 154L170 161H102L80 152H0Z",
      140,
      150,
      0,
      1 + breath * 0.012,
      1 + breath * 0.016 + alert * 0.07,
    );
  } else if (i === 4) {
    let stretch = hop / 49;
    c.translate(126, 185);
    c.scale(
      1 + stretch * 0.09,
      1 - stretch * 0.07 + alert * 0.06 + breath * 0.007,
    );
    c.translate(-126, -185);
    part(im, "M0 89L120 89L155 76L188 68L280 65V230H0Z");
    part(
      im,
      "M60 0H193L184 75L140 87L76 85Z",
      164,
      80,
      0.1 * sin(3 * s) + 0.48 * alert - stretch * 0.23,
    );
  } else if (i === 5) {
    let beat = sin(14 * s) * (0.62 + 0.38 * cos(2 * s));
    part(im, "M0 134L99 123L132 105L164 70L245 59V235H0Z");
    part(
      im,
      "M0 0H140L144 99L114 127L56 140L0 108Z",
      125,
      115,
      0.56 * beat,
      1,
      0.8 + 0.2 * cos(s * 14),
    );
  } else {
    c.translate(0, base);
    c.scale(1, 1 + alert * 0.035);
    c.translate(0, -base);
    quadruped(a, im, breath, alert);
    if (
      i === 0 &&
      mode !== "noise" &&
      !p &&
      t - changed > 15 &&
      a.motion === 0 &&
      !reduced.matches &&
      a.clock % 12 > 3.2 &&
      a.clock % 12 < 4.12
    ) {
      ellipse(193, 98, 7.5, 7.5, "#dba064");
      c.strokeStyle = "#613d24";
      c.lineWidth = 2.7;
      c.stroke(new Path2D("M188 98Q193 104 198 98"));
    }
  }
  c.restore();
}
// Feet, refuge, scale, response timing, roaming radius and visible half-width.
const residents = [
  ["forest_bear", 206, 623, -115, 0.49, 175, 1.43, 3.0, 113, 81],
  ["moss_moose", 1118, 508, 1740, 0.57, 272, 1.66, 3.25, 83, 68],
  ["woodland_wolf", 1454, 551, 1710, 0.52, 195, 0.93, 1.8, 44, 65],
  ["raccoon", 488, 615, 186, 0.48, 184, 1.36, 2.4, 77, 54],
  ["forest_owl", 255, 225, -105, 0.4, 198, 1.42, 2.78, 103, 47],
  ["butterfly", 1353, 321, 1625, 0.3, 164, 0.04, 1.75, 91, 26],
  ["badger", 1219, 773, 1457, 0.46, 177, 1.18, 1.76, 46, 62],
  ["squirrel", 341, 810, -80, 0.425, 189, 0.46, 2.1, 0, 41],
  ["hedgehog", 770, 763, 623, 0.39, 162, 1.53, 2.14, 21, 44],
  ["chipmunk", 830, 673, 1020, 0.4, 170, 0.3, 1.62, 63, 39],
  ["mushroom_sprite", 469, 798, 625, 0.36, 205, 0.72, 1.8, 0, 34],
  ["woodpecker", 153, 513, -73, 0.32, 205, 0.23, 1.83, 0, 33],
];
residents.forEach(
  ([id, x, y, home, k, base, delay, duration, radius, width], n) =>
    animals.push({
      id,
      x,
      y,
      home,
      k,
      base,
      delay,
      duration,
      radius,
      width,
      i: n + 6,
      step: 0,
      p: 0,
      dir: [1, 2, 6].includes(n) ? -1 : 1,
      offset: 0,
      clock: 0,
    }),
);
let count = 18;
for (const b of document.querySelectorAll("[data-count]"))
  b.onclick = () => {
    count = Number(b.dataset.count);
    document
      .querySelectorAll("[data-count]")
      .forEach((el) => el.setAttribute("aria-pressed", el === b));
    draw();
  };
function wander(a, dt) {
  const u = (a.clock / (10 + a.i * 0.43) + a.i * 0.135) % 1;
  const path =
    ease(u * 4) - 2 * ease((u - 0.34) * 3.1) + ease((u - 0.77) / 0.23);
  let next = a.x + a.radius * path;
  if (!a.radius) return;
  // Ground neighbours reserve room for one another before taking a step.
  if (a.i !== 10 && a.i !== 11)
    for (const b of animals) {
      if (
        b === a ||
        b.i >= count ||
        b.p ||
        abs(a.y - b.y) > 74 ||
        !Number.isFinite(b.pos)
      )
        continue;
      const gap = a.width + (b.width ?? [75, 78, 44, 86, 56, 46][b.i]) + 15;
      next =
        a.x < b.x ? Math.min(next, b.pos - gap) : Math.max(next, b.pos + gap);
    }
  const distance = Math.min(abs(next - a.x - a.offset), dt * 96);
  a.offset += Math.sign(next - a.x - a.offset) * distance;
}
function stride(a, im) {
  const [cut, back, front, feet] = {
    moss_moose: [
      199,
      55,
      155,
      [
        [53, 270],
        [78, 269],
        [158, 270],
        [179, 270],
      ],
    ],
    woodland_wolf: [
      165,
      133,
      219,
      [
        [134, 195],
        [162, 190],
        [226, 195],
        [249, 192],
      ],
    ],
    raccoon: [
      159,
      87,
      178,
      [
        [91, 183],
        [124, 179],
        [178, 183],
        [204, 179],
      ],
    ],
    badger: [
      151,
      92,
      180,
      [
        [92, 177],
        [122, 172],
        [187, 176],
        [211, 171],
      ],
    ],
  }[a.id];
  const w = a.motion;
  // Rotate the original painted legs about their hip and shoulder.
  for (let j = 0; j < 4; j++) {
    const phase = 2 * pi * (a.step + ([0, 3].includes(j) ? 0 : 0.5));
    const start = j === 0 ? back - 21 : (feet[j - 1][0] + feet[j][0]) / 2;
    const end = j === 3 ? im.width : (feet[j][0] + feet[j + 1][0]) / 2;
    const pivot = j < 2 ? back : front;
    part(
      im,
      "M" + start + " " + (cut - 4) + "H" + end + "V310H" + start + "Z",
      pivot,
      cut - 4,
      -w * cos(phase) * (a.i === 7 ? 0.31 : 0.44),
      1,
      1 - 0.21 * w * Math.max(0, -sin(phase)),
    );
  }
  part(
    im,
    "M0 0H340V" + cut + "H" + (back - 21) + "V300H0Z",
    im.width / 2,
    cut,
    0,
    1,
    1 + 0.012 * sin(t * 2 + a.i) + a.alert * 0.045,
  );
}
// Lateral sequence: hind, same-side fore, opposite hind, opposite fore.
// Distance is measured in unscaled sprite pixels. The support paw cancels
// body travel exactly, including slow starts and variable frame durations.
const bearCycle = 156,
  support = 0.62;
function pawAt(phase, fore, far) {
  const u = (phase + 2 - (far ? 0.5 : 0) - (fore ? 0.19 : 0)) % 1;
  const q = clamp((u - support) / (1 - support));
  const lift = sin(pi * q) ** 2;
  const advance = bearCycle * (support / 2 - u + ease(q));
  return {
    x: (fore ? 205 : 52) + advance,
    y: (far ? 169 : 175) - lift * (fore ? 28 : 24),
    lift,
    roll: lift * (0.19 + 0.37 * cos(pi * q)),
    stance: u <= support,
  };
}
function bearLeg(im, fore, far, rootX, rootY, paw) {
  const x = paw.x,
    y = paw.y - 11;
  const bend = (fore ? -1 : 1) * (9 + 12 * paw.lift);
  const kneeX = rootX + (x - rootX) * 0.51 + bend,
    kneeY = (rootY + y) * 0.5;
  const ankleX = x + (fore ? 1 : -7) - 6 * paw.lift;
  const leg = new Path2D();
  if (!fore) {
    // Let the haunch carry the upper leg. Flex the hock below it, without
    // pinching the calf as the paw rolls back for the next swing.
    const trail = clamp((rootX - ankleX) / 60);
    const hockX = ankleX + (rootX - ankleX) * 0.26 - 6 * paw.lift;
    const hockY = y - 18;
    const rump = rootX - 39;
    leg.moveTo(rump, rootY - 6);
    leg.bezierCurveTo(
      rump - 2,
      rootY + 21,
      hockX - 17,
      hockY - 12,
      hockX - 17,
      hockY,
    );
    leg.quadraticCurveTo(ankleX - 18, y - 7, ankleX - 16, y + 3);
    leg.quadraticCurveTo(ankleX, y + 15, ankleX + 17, y + 3);
    leg.quadraticCurveTo(ankleX + 16, y - 6, hockX + 17 + trail * 7, hockY + 2);
    leg.bezierCurveTo(
      rootX + 6 + 8 * paw.lift,
      rootY + 44,
      rootX + 34,
      rootY + 37,
      rootX + 32,
      rootY + 2,
    );
    leg.bezierCurveTo(
      rootX + 34,
      rootY - 41,
      rump + 9,
      rootY - 51,
      rump,
      rootY - 6,
    );
  } else {
    leg.moveTo(rootX - 31, rootY);
    leg.bezierCurveTo(
      rootX - 31,
      rootY + 19,
      kneeX - 22,
      kneeY - 9,
      kneeX - 20,
      kneeY + 3,
    );
    leg.quadraticCurveTo(ankleX - 17, y - 9, ankleX - 16, y + 2);
    leg.quadraticCurveTo(ankleX, y + 14, ankleX + 16, y + 3);
    leg.quadraticCurveTo(ankleX + 13, y - 7, kneeX + 20, kneeY + 2);
    leg.bezierCurveTo(
      kneeX + 26,
      kneeY - 11,
      rootX + 32,
      rootY + 22,
      rootX + 31,
      rootY,
    );
    leg.bezierCurveTo(
      rootX + 30,
      rootY - 37,
      rootX - 29,
      rootY - 40,
      rootX - 31,
      rootY,
    );
  }
  c.save();
  c.clip(leg);
  c.fillStyle = "#9f663a";
  c.fillRect(-80, 0, 460, 200);
  if (fore || far)
    c.drawImage(im, 54, 26, 141, 82, rootX - 95, rootY - 35, 190, 128);
  else {
    // Match the torso's coat at the hip, use solid fur below the joint.
    c.drawImage(im, 47, 22, 94, 86, -53, rootY - 6, 178, 111);
  }
  const shade = c.createLinearGradient(0, rootY - 10, 0, y);
  shade.addColorStop(0, far ? "#351b0c61" : "#71381300");
  if (!far && !fore) shade.addColorStop(0.53, "#60260b00");
  shade.addColorStop(1, far ? "#32180c80" : "#60260b3a");
  c.fillStyle = shade;
  c.fillRect(-80, 0, 460, 200);
  c.restore();
  c.save();
  c.translate(ankleX, y);
  c.rotate(paw.roll);
  c.fillStyle = far ? "#754425" : "#95592f";
  c.fill(
    new Path2D("M-16 -3 Q-19 10 -8 11 L21 11 Q31 10 25 2 Q22 -3 13 -4 L7 -7Z"),
  );
  c.strokeStyle = far ? "#5a331c" : "#754020";
  c.lineWidth = 1.7;
  c.stroke(new Path2D("M13 5Q16 6 16 10M19 5Q22 6 22 9"));
  c.restore();
}
function walkBear(a, im) {
  const phase = a.step % 1,
    move = a.bearWeight || 0;
  const bob = move * 3.2 * cos(phase * 4 * pi);
  const pitch = 0.021 * move * sin(phase * 4 * pi) - 0.032 * a.alert;
  const back = 80 + bob - 74 * pitch,
    front = 85 + bob + 74 * pitch;
  function leg(fore, far) {
    const paw = pawAt(phase, fore, far);
    if (!paw.stance) {
      paw.y = (far ? 169 : 175) + (paw.y - (far ? 169 : 175)) * move;
      paw.roll *= move;
      paw.lift *= move;
    }
    bearLeg(im, fore, far, fore ? 202 : 57, fore ? front : back, paw);
  }
  leg(false, true);
  leg(true, true);
  leg(false, false);
  c.save();
  c.translate(134, 80 + bob);
  c.rotate(pitch);
  c.scale(1, 1 + 0.009 * sin(a.clock * 2));
  c.translate(-134, -80);
  // Only the back, belly, neck and face are part of the rigid torso.
  part(
    im,
    "M0 0H320V89H253 Q213 110 187 121 Q121 149 52 122 C29 112 19 85 14 83 L0 83Z",
  );
  c.restore();
  leg(true, false);
}
// Arc away from the trunk, skim across the meadow edge and brake before gripping bark.
function flight(a, im) {
  const p = a.p,
    rise = ease(p / 0.56),
    spread = ease(p / 0.16);
  const x = 151 - 236 * p,
    y = 485 - 67 * rise + 18 * sin(pi * p * 2) + 7 * spread * sin(p * 11);
  listen(a, 137, 422);
  c.save();
  c.translate(x, y);
  c.scale(0.32 * a.dir, 0.32);
  c.rotate(0.8 * spread + 0.11 * sin(p * 9) * spread);
  c.translate(-71, -117);
  part(
    im,
    "M0 0H138V240H0Z",
    94,
    151,
    (1 - spread) * 0.17 * Math.min(0, sin(t * 17)) * Math.max(0, sin(t * 2)),
  );
  if (spread > 0) {
    c.translate(75, 110);
    c.rotate(0.75 * spread + 1.06 * sin(t * 21) * spread);
    c.scale(1, 1 + 0.35 * spread);
    c.fillStyle = "#524940";
    c.fill(
      new Path2D(
        "M0 0 Q-30 -24 -101 28 Q-93 32 -80 29 Q-85 37 -74 35 Q-24 34 0 0",
      ),
    );
    c.strokeStyle = "#8a7d69";
    c.lineWidth = 3;
    c.stroke(new Path2D("M-18 6 L-75 22 M-24 12 L-62 25"));
  }
  c.restore();
}

function resident(n, individual) {
  if (n >= count) return;
  const a = individual ?? animals[n],
    { id, k, p, dir, base } = a,
    im = n === 6 ? art.bear_walk : art[id],
    s = a.clock + n;
  let x = a.pos,
    y = a.y,
    angle = 0,
    sy = 1 + 0.015 * sin(s * 2) + a.alert * 0.05;
  if (p >= 1) return;
  if (n === 17) return flight(a, im);
  if (n === 10) y += 29 * sin(s * 1.24) - p * 62;
  if (n === 11)
    y += 31 * sin(s * 2) + 13 * sin(s * 4.1) - p * (a.free ? 48 : 195);
  if (!a.free && n === 9) {
    y += 132 * p * p;
    if (p > 0.35) x += 70 * sin(pi * clamp((p - 0.35) / 0.65));
  }
  if (n === 12) y += 34 * p;
  if (n === 13) y -= abs(sin(p * pi * 6)) * 25;
  if (!a.free && n === 14) y += p * 21;
  if (!a.free && n === 15) y -= p * 74;
  if (n === 16) y -= (a.free ? 0 : p * 2) + abs(sin(p * pi * 4)) * 15;
  if (!p && !a.motion && !a.alert) {
    // Different rest poses between patrols.
    const pulse = Math.max(0, sin(s * 1.46)) ** 3;
    if (n === 7) angle = 0.065 * pulse;
    if (n === 8) {
      angle = -0.1 * pulse;
      sy += 0.04 * pulse;
    }
    if (n === 9) {
      angle = 0.045 * sin(6 * s) * pulse;
      sy -= 0.08 * pulse;
    }
    if (n === 12) {
      angle = 0.12 * pulse;
      sy -= 0.07 * pulse;
    }
  }
  if (n === 14) y -= 2 * a.motion * abs(sin(2 * pi * a.step));
  if (n === 15) y -= sin(pi * (a.step % 1)) * 12 * a.motion;
  if (n !== 10 && n !== 11 && n !== 17)
    ellipse(
      x,
      y,
      im.width * k * 0.315,
      6,
      "rgba(75,85,29," + 0.18 * (1 - p) + ")",
    );
  listen(a, x, y - (base - 32) * k - 34);
  c.save();
  c.translate(x, y);
  c.scale(dir * k, k);
  c.rotate(angle);
  c.scale(1, n === 6 ? 1 : sy);
  c.translate(-im.width / 2, -base);
  switch (n) {
    case 7:
    case 8:
    case 9:
    case 12:
      stride(a, im);
      break;
    case 10: {
      const beat = sin(t * 6.2 + (a.phase || 0)) * 0.56;
      part(im, "M0 0H112V158H0Z", 108, 125, beat);
      part(im, "M180 0H295V158H180Z", 182, 125, -beat);
      part(im, "M100 0H190V240H100Z", 145, 130, 0.07 * sin(s * 2));
      break;
    }
    case 11:
      part(
        im,
        null,
        112,
        98,
        0.18 * sin(s * 4),
        0.64 + 0.36 * cos(t * 17 + (a.phase || 0)),
        1,
      );
      break;
    case 13:
      part(im, "M0 0H110V220H0Z", 102, 150, 0.14 * sin(s * 3));
      part(im, "M100 0H260V220H100Z", 135, 172, 0.045 * sin(s * 11));
      break;
    case 16:
      part(im, "M0 120H245V240H0Z");
      part(im, "M0 0H245V134H0Z", 122, 120, 0.065 * sin(s * 2.2));
      break;
    case 6:
      walkBear(a, im);
      break;
    default:
      part(im, null, im.width / 2, base, 0.045 * sin(s * 3) - a.motion * 0.07);
  }
  c.restore();
}

function update(a, dt) {
  const noisy = mode === "noise",
    elapsed = t - changed,
    i = a.i;
  const delay = noisy
    ? a.delay + 0.83
    : mode === "recover"
      ? (i < 6 ? i * 0.46 : ((i * 7) % 13) * 0.29) + 0.23
      : 0;
  a.alert = noisy ? ease((elapsed - a.delay) * 5) * (1 - ease(a.p * 3)) : 0;
  let old = a.pos ?? a.x;
  if (elapsed > delay) {
    let speed = noisy ? 1 : 0.82;
    if (
      !noisy &&
      [1, 3, 4, 9, 12, 14, 15, 16].includes(i) &&
      a.p > 0.68 &&
      a.p < 0.83
    )
      speed = 0.24;
    a.p = clamp(a.p + (dt * (noisy ? 1 : -1) * speed) / a.duration);
  }
  if (!noisy && a.p === 0) {
    a.clock = (a.clock || 0) + dt;
    if (i >= 6) wander(a, dt);
    else {
      let u = (a.clock / (12 + i) + [0, 0.51, 0, 0.03, 0.02, 0.0][i]) % 1;
      a.offset =
        [94, 55, 0, 115, 86, 449][i] *
        (ease(u * 5) - 2 * ease((u - 0.36) * 3.2) + ease((u - 0.83) * 5.89));
    }
  }
  if (i === 5 && !noisy && a.p === 0) a.offset = 449 * sin(a.clock * 0.38);
  a.pos = (a.x + a.offset) * (1 - a.p) + a.home * a.p;
  stepMotion(a, old, dt);
}
function stepMotion(a, old, dt) {
  const i = a.i;
  const dx = a.pos - old;
  if (abs(dx) > 0.002 && ![2, 10, 16].includes(i)) a.dir = Math.sign(dx);
  if (i === 6) {
    a.stride = bearCycle / 2;
    a.motion = abs(dx) > 0.001 ? 1 : 0;
    a.bearWeight =
      (a.bearWeight || 0) + (a.motion - (a.bearWeight || 0)) * clamp(dt * 12);
    a.step = (a.step + abs(dx) / (a.k * bearCycle)) % 1;
    return;
  }
  a.stride =
    i === 7
      ? 41
      : i === 14
        ? 17
        : i >= 8
          ? 24
          : i === 0
            ? 77
            : i === 1
              ? 41
              : i === 4
                ? 133
                : 55;
  a.step += abs(dx) / (a.k * a.stride * (i === 4 ? 1 : 2));
  a.motion = clamp(abs(dx) / Math.max(0.001, dt) / 28);
}
function draw() {
  if (window.meadowLab) return meadowLab.paint();
  c.drawImage(art.meadow, 0, 0, 1600, 900);
  c.save();
  c.globalAlpha = 0.85;
  c.drawImage(grove, 0, 0);
  c.restore();
  const sway = 0.024 * sin(t * 1.4);
  prop("flowers", 627, 485, 54, sway);
  prop("flowers", 1485, 526, 84, -sway);
  resident(10);
  resident(11);
  drawActor(animals[5]);
  resident(17);
  resident(7);
  resident(8);
  drawActor(animals[0]);
  drawActor(animals[1]);
  resident(15);
  prop("rock", 1010, 623, 343);
  prop("flowers", 906, 619, 100, sway);
  for (let j = 0; j < 3; j++) {
    let u = (t * 0.42 + j * 0.33) % 1;
    ellipse(
      1210,
      627,
      12 + u * 83,
      3 + u * 10,
      "rgba(255,255,240," + (1 - u) * (0.34 + animals[2].p * 0.52) + ")",
      true,
    );
  }
  prop("reeds", 1440, 679, 183, sway);
  c.drawImage(art.pond_frog, 0, 155, 269, 41, 1234, 669, 112, 18);
  drawActor(animals[2]);
  resident(6);
  resident(9);

  resident(13);
  drawActor(animals[3]);
  prop("bush", 130, 790, 375, sway * 0.35 + rustle(animals[3]));
  peek(animals[3], 191, 682);
  prop("flowers", 277, 791, 145, -sway);
  resident(14);
  resident(16);
  if (count === 18) prop("rock", 625, 810, 278);
  resident(12);
  drawActor(animals[4]);
  prop("bush", 1480, 845, 348, -sway * 0.5 + rustle(animals[4]));
  peek(animals[4], 1416, 752);
  prop("flowers", 1342, 845, 115, sway);
  prop("flowers", 660, 841, 102, sway);
  prop("rock", 40, 937, 363);
  prop("flowers", 198, 937, 217, sway);
  prop("flowers", 1556, 953, 268, -sway);
}
function frame(now) {
  const dt = Math.min(0.055, (now - prev) / 1000);
  prev = now;
  if (!paused && (!reduced.matches || window.meadowLab?.isGrowing())) {
    if (!reduced.matches) t += dt;
    if (window.meadowLab) meadowLab.advance(dt);
    else animals.forEach((a) => update(a, dt));
    draw();
  }
  requestAnimationFrame(frame);
}
function setMode(next) {
  mode = next;
  if (window.meadowLab) meadowLab.transition(next);
  changed = t;
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.setAttribute("aria-pressed", b.id === mode));
  if (reduced.matches) {
    animals.forEach((a) => {
      a.p = mode === "noise" ? 1 : 0;
      update(a, 0);
    });
    draw();
  }
}
reduced.addEventListener("change", () => setMode(mode));
function pause() {
  paused = !paused;
  $("#pause").textContent = paused ? "▶" : "Ⅱ";
  $("#pause").ariaLabel = paused ? "Resume" : "Pause";
}
document.querySelectorAll("nav button").forEach(
  (b) =>
    (b.onclick = () => {
      if (paused) pause();
      setMode(b.id);
    }),
);
$("#pause").onclick = pause;
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
let timer;
function wake() {
  $("main").classList.remove("dim");
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!paused && !document.querySelector(":focus-visible"))
      $("main").classList.add("dim");
  }, 6000);
}
for (const e of ["pointermove", "pointerdown", "keydown", "focusin"])
  document.addEventListener(e, wake);
document.addEventListener("keydown", (e) => {
  if (["1", "2", "3"].includes(e.key))
    document.querySelectorAll("nav button")[+e.key - 1].click();
});
Promise.all(
  [
    "bear_walk",
    "meadow",
    "rock",
    "flowers",
    "reeds",
    "bush",
    ...animals.map((a) => a.id),
  ].map(async (id) => {
    let im = (art[id] = new Image());
    im.src = "art/" + id + ".webp";
    await im.decode();
  }),
).then(() => {
  if (window.meadowLab) meadowLab.start();
  else animals.forEach((a) => update(a, 0));
  draw();
  wake();
  requestAnimationFrame(frame);
});
