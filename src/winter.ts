import * as T from "three";
import { group, ball, box, rod, bake, cream, wood, gold, ring } from "./art";
import { route, free, type Point } from "./controller";
import type { Area } from "./world";

export function kitten(scene: T.Scene) {
  const cat = group(scene, 0, 0, 2.8),
    body = group(cat),
    tail = group(cat, 0, 0.19, -0.2),
    fur = "#e48b47";
  ball(body, fur, 0, 0.21, 0, 0.164, 0.17, 0.27);
  ball(body, cream, 0, 0.21, 0.132, 0.135, 0.155, 0.16);
  ball(body, fur, 0, 0.41, 0.18, 0.208, 0.18, 0.176);
  for (const d of [-1, 1]) {
    rod(body, fur, d * 0.122, 0.562, 0.17, 0.012, 0.187, 0.096, 4).rotation.z =
      -d * 0.17;
    ball(body, "#f5a696", d * 0.12, 0.558, 0.218, 0.04, 0.056, 0.02);
    ball(body, "#30212a", d * 0.08, 0.42, 0.341, 0.025, 0.034, 0.015);
    ball(body, cream, d * 0.08, 0.43, 0.354, 0.009);
    ball(body, cream, d * 0.036, 0.36, 0.344, 0.054, 0.04, 0.026);
    for (const h of [-1, 1])
      box(
        body,
        cream,
        d * 0.119,
        0.36 + 0.017 * h,
        0.354,
        0.11,
        0.008,
        0.007,
      ).rotation.z = d * h * 0.15;
    for (const j of [-1, 1])
      ball(body, cream, d * 0.096, 0.067, j * 0.14, 0.059, 0.08, 0.079);
    for (let j = 0; j < 3; j++)
      ball(
        body,
        "#b15d33",
        d * 0.15,
        0.26,
        -0.144 + j * 0.095,
        0.018,
        0.063,
        0.023,
      );
  }
  ball(body, "#ba5364", 0, 0.38, 0.373, 0.02, 0.015, 0.009);
  ring(body, "#35877d", 0, 0.29, 0.146, 0.143, 0.019);
  ball(body, gold, 0, 0.27, 0.307, 0.025);
  for (let i = 0; i < 11; i++)
    ball(
      tail,
      i > 7 ? cream : fur,
      0,
      i * 0.034,
      -Math.sin(i * 0.29) * 0.126,
      0.047,
    );
  bake(body);
  bake(tail);
  let path: Point[] = [],
    next = 0,
    playUntil = 0,
    mode = "",
    previous: Area | undefined;
  const yarn = ball(scene, "#e55372", 0, 0, 0, 0.106);
  const landing = new T.Vector3();
  let perch: T.Vector3 | undefined;
  let thrown = false;
  function toss(a: Area, dest: T.Vector3, t: number) {
    if (playUntil <= t || !free(a, true, dest.x, dest.z)) return false;
    const way = route(a, true, cat.position, dest);
    if (!way) return false;
    landing.copy(dest);
    path = way;
    thrown = true;
    playUntil = t + 10;
    return true;
  }
  function update(
    a: Area,
    t: number,
    dt: number,
    hero: T.Group,
    seat?: T.Vector3,
    lap = false,
    heading = hero.rotation.y,
  ) {
    cat.visible = true;
    if (seat) playUntil=0;
    const p = cat.position,
      playing = playUntil > t && !seat;
    const state = seat ? (lap ? "lap" : "feet") : playing ? "play" : "walk";
    if (previous !== a) {
      previous = a;
      next = 0;
      path = [];
      if (!free(a, true, p.x, p.z)) p.copy(hero.position);
    }
    if (mode !== state) {
      mode = state;
      next = perch ? t+0.6 : 0;
      path = perch ? [perch] : [];
      perch=undefined;
      thrown = false;
    }
    const dest = new T.Vector3(Math.sin(heading), 0, Math.cos(heading))
      .multiplyScalar(seat ? 0.86 : 0.73)
      .add(seat || hero.position)
      .setY(0);
    if (
      t >= next &&
      !thrown &&
      !(
        seat &&
        (cat.position.y > 0.1 ||
          (mode === "feet" && p.distanceToSquared(seat) < 0.8))
      )
    ) {
      next = t + (playing ? 0.65 : seat ? 1.4 : 4);
      if (mode === "walk")
        dest.set(Math.random() * 11 - 5.5, 0, Math.random() * 8 - 2);
      if (playing) dest.x += Math.sin(t * 4) * 0.59;
      if (!free(a, true, dest.x, dest.z) && mode !== "walk")
        dest.copy(hero.position);
      path =
        route(a, true, p, dest) ??
        (seat ? route(a, true, p, hero.position) : null) ??
        [];
    }
    const q = path[0],
      goal = new T.Vector3();
    if (q) goal.set(q.x, 0, q.z);
    else goal.copy(p).setY(0);
    const settled =
      seat && Math.hypot(seat.x - p.x, seat.z - p.z) < 1.7 && !path.length;
    if(settled&&!perch)perch=p.clone().setY(0);
    if (settled)
      goal
        .set(0, lap ? 0.48 : -seat.y, lap ? 0.32 : 0.49)
        .applyQuaternion(hero.quaternion)
        .add(seat);
    const delta = goal.sub(p),
      dist = delta.length();
    if (dist > 0.01) {
      p.addScaledVector(
        delta,
        Math.min(1, (dt * (seat || playing ? 2.55 : 1.05)) / dist),
      );
      cat.rotation.y = Math.atan2(delta.x, delta.z);
    }
    if (q && dist < 0.09) path.shift();
    if (settled) cat.rotation.y = hero.rotation.y + 0.3;
    tail.rotation.z = 0.61 * Math.sin(t * 3);
    body.rotation.x = settled ? -0.17 : 0;
    body.position.y = playing
      ? 0.22 * Math.abs(Math.sin(t * 6))
      : q
        ? 0.04 * Math.abs(Math.sin(t * 9))
        : 0;
    yarn.visible = playing;
    if (playing) {
      yarn.position.lerp(thrown ? landing : dest, 1 - Math.exp(-dt * 9));
      yarn.position.y = 0.12 + Math.abs(Math.sin(t * 6)) * 0.14;
      if (
        thrown &&
        !path.length &&
        Math.hypot(p.x - landing.x, p.z - landing.z) < 0.35
      ) {
        thrown = false;
        next = t + 0.45;
        return "caught";
      }
    }
    return seat && (!settled || dist > 0.09) ? "approach" : mode;
  }
  return {
    cat,
    update,
    toss,
    play(t: number) {
      playUntil = t + 15;
      thrown = false;
      next = 0;
    },
    hide() {
      cat.visible = yarn.visible = false;
      playUntil = 0;
    },
  };
}

export function festiveLights(wall: T.Group) {
  const garland = group(wall, 0, 3.16, 0.36);
  const bulbs = [0xff474d, 0xffd553, 0x62ffe1, 0xff98df].map(
    (color) => new T.MeshBasicMaterial({ color }),
  );
  for (let i = -15; i <= 15; i++) {
    const y = -0.18 * (1 + Math.cos(i * 0.62));
    const bulb = ball(garland, cream, i * 0.34, y, 0, 0.063, 0.086, 0.063);
    bulb.material = bulbs[(i + 16) % 4];
    if (i < 15)
      box(
        garland,
        wood,
        (i + 0.5) * 0.34,
        y + 0.08,
        0,
        0.36,
        0.021,
        0.02,
      ).rotation.z = 0.32 * Math.sin((i + 0.5) * 0.62);
  }
  return (minute: number) => {
    garland.visible = minute >= 1050 || minute < 420;
  };
}

export function snowfall(parent: T.Object3D) {
  const coords = new Float32Array(3 * 550);
  for (let i = 0; i < coords.length; i += 3) {
    coords[i] = Math.random() * 22 - 10;
    coords[i + 1] = Math.random() * 10;
    coords[i + 2] = Math.random() * 28 - 8;
  }
  const points = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(coords, 3),
    ),
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.055,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  parent.add(points);
  return (dt: number, t: number) => {
    points.position.x = Math.sin(t * 0.39) * 0.76;
    for (let i = 1; i < coords.length; i += 3)
      coords[i] = (coords[i] + 10 - dt * (0.55 + (i % 7) * 0.09)) % 10;
    points.geometry.attributes.position.needsUpdate = true;
  };
}
export function hearth(wall: T.Group) {
  const g = group(wall, 0, 0, 0.26);
  box(g, wood, 0, 0.73, 0, 1.86, 1.46, 0.41, 0.06);
  box(g, "#442732", 0, 0.64, 0.213, 1.42, 1.02, 0.06, 0.06);
  for (const h of [0.13, 1.44]) box(g, cream, 0, h, 0, 2.02, 0.18, 0.64, 0.04);
  for (let i = -3; i <= 3; i++)
    box(g, "#bc694b", i * 0.24, 1.25, 0.227, 0.226, 0.15, 0.079, 0.014);
  bake(g);
  const glow = new T.PointLight(0xff8532, 3, 3.9);
  glow.position.set(0, 0.74, 0.65);
  g.add(glow);
  const fire = group(g, 0, 0.25, 0.274);
  for (let i = -3; i <= 3; i++) {
    const m = ball(
      fire,
      "#ff952f",
      0.15 * i,
      0.23,
      0,
      0.111,
      0.31 - Math.abs(i) * 0.037,
      0.062,
    );
    m.material = new T.MeshBasicMaterial({
      color: i % 2 ? 0xff7829 : 0xffd550,
    });
  }
  return (t: number) => {
    fire.scale.y = 1 + 0.13 * Math.sin(t * 9) + 0.09 * Math.sin(t * 14);
    glow.intensity = 3 * fire.scale.y;
  };
}
