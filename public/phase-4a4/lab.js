// Loaded before meadow.js. Initialise only once the shared art is decoded.
window.meadowLab = (() => {
  const random = (min, max) => min + Math.random() * (max - min);
  const weights = [2, 2, 3, 5, 10, 9, 2, 2, 3, 5, 3, 10, 4, 7, 6, 7, 3, 2];
  const air = (i) => [5, 10, 11].includes(i);
  const fixed = (i) => i === 2 || i === 17;
  const group = (i) => (air(i) ? 1 : fixed(i) ? 2 : 0);
  // Foot lines have independent clear spans around the pond, rocks and bushes.
  const field = [
    [502, 274, 1560],
    [586, 44, 874],
    [668, 300, 927],
    [753, 310, 518],
    [756, 766, 1300],
    [828, 254, 525],
    [824, 772, 1328],
    [541, 1200, 1550],
  ];
  const sky = [
    [182, 150, 1160],
    [279, 175, 1530],
    [359, 370, 1480],
  ];
  const widths = [
    108, 89, 50, 90, 60, 51, 82, 73, 66, 57, 49, 29, 65, 43, 44, 41, 34, 32,
  ];
  let herd = [],
    serial = 0,
    growing = false,
    elapsed = 0,
    total = 0,
    last = -1;
  function species() {
    let best = -1,
      value = -1;
    for (let i = 0; i < 18; i++) {
      const n = herd.filter((a) => a.i === i).length;
      if (i === last || n >= (fixed(i) ? 1 : weights[i] <= 3 ? 2 : 5)) continue;
      if (air(i) && herd.filter((a) => air(a.i)).length >= 8) continue;
      const score =
        ((n ? 1 : 1000) * weights[i]) / (1 + n) ** 2 / -Math.log(Math.random());
      if (score > value) {
        best = i;
        value = score;
      }
    }
    return best;
  }
  function place(i) {
    const proto = animals[i];
    if (fixed(i))
      return {
        x: proto.x,
        y: proto.y,
        left: proto.x,
        right: proto.x,
        k: proto.k,
        r: widths[i],
      };
    const lanes = air(i) ? sky : field;
    let best = -Infinity,
      chosen;
    for (let j = 0; j < 150; j++) {
      const [lane, l, h] = lanes[j % lanes.length];
      const y = lane + random(-13, 13);
      const scale =
        random(0.91, 1.04) *
        (air(i) ? 0.94 : 0.72 + (0.31 * (y - 490)) / 340) *
        (herd.length >= 24 ? 0.83 : 1);
      const r = widths[i] * scale,
        left = l + r,
        right = h - r;
      if (right - left < 18 || (!air(i) && widths[i] > 64 && y > 790)) continue;
      const x = random(left, right);
      let score = 270;
      for (const a of herd) {
        const dx = abs(x - a.x),
          dy = abs(y - a.y);
        const gap = Math.hypot(dx, dy) - r - a.r;
        score = Math.min(
          score,
          gap - (a.i === i ? Math.max(0, 150 - dx - dy) : 0),
        );
      }
      score += random(0, 14);
      if (score > best) {
        best = score;
        chosen = { x, y, left, right, k: proto.k * scale, r };
      }
    }
    return chosen;
  }
  function refuge(a, enter = false) {
    if (fixed(a.i)) return;
    const options = [
      [-125, a.y],
      [1725, a.y],
    ];
    if (!air(a.i) && a.r < 58 && ![0, 1, 7].includes(a.i) && a.y > 660)
      options.push([130, 742], [1480, 796]);
    if ([14, 16, 15].includes(a.i) && a.y > 685) options.push([625, 786]);
    // Never send a ground actor across the pond.
    if (Math.abs(a.y - 668) < 14) options.splice(1);
    let best = Infinity;
    for (const [x, y] of options) {
      const crowd = herd.filter(
        (b) => b !== a && b.home === x && abs(b.hy - y) < 58,
      ).length;
      const cost =
        abs(a.x - x) +
        abs(y - a.y) * 2 +
        crowd * 90 +
        random(0, enter ? 330 : 55);
      if (cost < best) {
        best = cost;
        a.home = x;
        a.hy = y;
      }
    }
    a.duration = Math.max(
      1.2,
      Math.min(5.8, abs(a.home - a.x) / (air(a.i) ? 260 : 185)),
    );
  }
  function add(enter) {
    const i = species(),
      slot = place(i);
    const a = {
      ...animals[i],
      ...slot,
      free: true,
      uid: ++serial,
      clock: random(0, 30),
      phase: random(0, 30),
      pos: slot.x,
      foot: slot.y,
      hy: slot.y,
      step: Math.random(),
      motion: 0,
      alert: 0,
      wait: random(0, 5),
      speed: random(32, 72) * (air(i) ? 2 : 1),
      target: slot.x,
      delay: random(0.08, 1.8),
      p: enter && !reduced.matches ? 1 : 0,
      hold: 0,
    };
    refuge(a, true);
    last = i;
    herd.push(a);
    total++;
    locate(a, 0);
  }
  function roam(a, dt) {
    if (fixed(a.i)) return;
    if (a.wait > 0) {
      a.wait -= dt;
      return;
    }
    if (abs(a.target - a.x) < 0.3) {
      a.target = random(a.left, a.right);
      a.wait = air(a.i) ? 0 : random(1.4, 6.8);
      return;
    }
    let x =
      a.x +
      Math.sign(a.target - a.x) * Math.min(abs(a.target - a.x), a.speed * dt);
    for (const b of herd) {
      if (
        b === a ||
        group(a.i) !== group(b.i) ||
        abs(a.y - b.y) >= (air(a.i) ? 88 : Math.max(72, (a.r + b.r) * 0.81))
      )
        continue;
      if (abs(x - b.x) < a.r + b.r + 12 && abs(x - b.x) < abs(a.x - b.x)) {
        a.target = a.x;
        a.wait = random(0.4, 1.5);
        return;
      }
    }
    a.x = x;
  }
  function locate(a, dt) {
    const old = a.pos;
    a.pos = a.x + (a.home - a.x) * a.p;
    a.foot = a.y + (a.hy - a.y) * a.p;
    stepMotion(a, old, dt);
  }
  function score() {
    document.querySelector("#score").textContent = growing
      ? herd.length + " / " + total
      : String(herd.length);
  }
  function advance(dt) {
    if (growing && mode !== "noise") {
      elapsed += dt;
      if (elapsed >= 4) {
        elapsed -= 4;
        if (herd.length < 40) add(true);
        else if (!herd.some((a) => a.leaving)) {
          const a = herd.find((a) => !fixed(a.i) && a.p === 0);
          if (a) {
            a.leaving = true;
            refuge(a);
          }
        }
        score();
      }
    }
    for (const a of herd) {
      if (reduced.matches) {
        if (a.leaving) a.p = 1;
        continue;
      }
      const hide = mode === "noise" || a.leaving;
      a.clock += dt;
      a.alert =
        mode === "noise"
          ? ease((t - changed - a.delay) * 5) * (1 - ease(a.p * 3))
          : 0;
      if (a.hold > 0) a.hold -= dt;
      else if (hide || a.p > 0)
        a.p = clamp(a.p + ((hide ? 1 : -1) * dt) / a.duration);
      else roam(a, dt);
      locate(a, dt);
    }
    const gone = herd.findIndex((a) => a.leaving && a.p >= 1);
    if (gone >= 0 && mode !== "noise") {
      herd.splice(gone, 1);
      add(true);
      score();
    }
  }
  function transition(next) {
    for (const a of herd) {
      if (next === "noise" && !a.p) refuge(a);
      a.hold = next === "noise" ? a.delay + 0.83 : random(0.1, 2.5);
      if (reduced.matches) {
        a.p = next === "noise" ? 1 : 0;
        locate(a, 0);
      }
    }
  }
  function paint() {
    c.drawImage(art.meadow, 0, 0, 1600, 900);
    c.save();
    c.globalAlpha = 0.85;
    c.drawImage(grove, 0, 0);
    c.restore();
    const sway = 0.024 * sin(t * 1.4);
    prop("flowers", 627, 485, 54, sway);
    prop("flowers", 1485, 526, 84, -sway);
    for (let j = 0; j < 3; j++) {
      const u = (t * 0.42 + j / 3) % 1;
      ellipse(
        1210,
        627,
        12 + 83 * u,
        3 + 10 * u,
        "rgba(255,255,240," + 0.44 * (1 - u) + ")",
        true,
      );
    }
    const queue = herd.map((a) => [
      a.foot,
      () => {
        const pose = { ...a, y: a.foot };
        if (a.i < 6) drawActor(pose);
        else resident(a.i, pose);
      },
    ]);
    for (const [id, x, y, w, lean] of [
      ["rock", 860, 623, 300, 0],
      ["flowers", 756, 623, 100, sway],
      ["reeds", 1440, 679, 183, sway],
      ["bush", 130, 790, 375, sway * 0.35],
      ["flowers", 277, 791, 145, -sway],
      ["rock", 625, 810, 278, 0],
      ["bush", 1480, 845, 348, -sway * 0.5],
      ["flowers", 1342, 845, 115, sway],
      ["flowers", 660, 841, 102, sway],
      ["rock", 40, 937, 363, 0],
      ["flowers", 198, 937, 217, sway],
      ["flowers", 1556, 953, 268, -sway],
    ])
      queue.push([y, () => prop(id, x, y, w, lean)]);
    queue.push([
      669,
      () => c.drawImage(art.pond_frog, 0, 155, 269, 41, 1234, 669, 112, 18),
    ]);
    queue.sort((a, b) => a[0] - b[0]).forEach((entry) => entry[1]());
  }
  function reset(auto) {
    growing = auto;
    elapsed = 0;
    total = 0;
    last = -1;
    herd = [];
    if (paused) pause();
    setMode("calm");
    const n = auto ? 1 : Number($("#density").value);
    for (let i = 0; i < n; i++) add(false);
    $("#grow").setAttribute("aria-pressed", auto);
    score();
    paint();
  }
  function start() {
    $("#density").onchange = $("#shuffle").onclick = () => reset(false);
    $("#grow").onclick = () => reset(!growing);
    reset(false);
  }
  return {
    isGrowing: () => growing,
    start,
    paint,
    advance,
    transition,
    get herd() {
      return herd;
    },
    get total() {
      return total;
    },
  };
})();
