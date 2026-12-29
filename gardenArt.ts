import * as T from "three";
import { type Obj, mesh, group, tau, gold, ball } from "./art";

// Shared indexed profiles. A folded leaf keeps its centre vein and curved tip
// without the hidden underside of an ellipsoid on every little flower.
function profile(vertices: number[], faces: number[]) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
const blade = profile(
  [
    -0.65, 0, 0, 0, 0.05, 0.7, 0.65, 0, 0, -0.3, 0.82, 0.54, 0.25, 0.82, 0.6, 0,
    1, 0.7,
  ],
  [0, 1, 3, 1, 4, 3, 1, 2, 4, 3, 4, 5],
);
const leafProfile = profile(
  [
    0, -1, 0, -1, -0.3, 0.3, 1, -0.3, 0.3, 0, 0.08, 1, -0.59, 0.58, 0.16, 0.59,
    0.58, 0.16, 0, 1, -0.3,
  ],
  [0, 3, 1, 0, 2, 3, 1, 3, 4, 3, 2, 5, 3, 6, 4, 3, 5, 6],
);
const rosette = profile(
  [
    0, -1, 0, -0.75, -0.63, 0.36, -1, 0.24, 0.59, -0.6, 0.9, 0.92, 0, 1, 0.73,
    0.6, 0.9, 0.92, 1, 0.24, 0.59, 0.75, -0.63, 0.36, 0, 0.14, 0,
  ],
  [0, 8, 1, 1, 8, 2, 2, 8, 3, 3, 8, 4, 4, 8, 5, 5, 8, 6, 6, 8, 7, 7, 8, 0],
);

export function sprig(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = mesh(p, leafProfile, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

export function grass(
  p: Obj,
  c: string,
  x: number,
  z: number,
  h: number,
  lean: number,
) {
  const o = mesh(p, blade, c, x, 0.001, z);
  o.scale.set(0.043, h, 0.085);
  o.rotation.z = lean;
}

export function petal(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const o = mesh(p, rosette, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

export function bloom(
  p: Obj,
  x: number,
  y: number,
  z: number,
  c: string,
  size: number,
  petals = 6,
  heart = gold,
) {
  const q = group(p, x, y, z);
  q.scale.setScalar(size);
  q.rotation.x = -0.45;
  for (let j = 0; j < petals; j++) {
    const a = (tau * j) / petals;
    petal(
      q,
      c,
      0.585 * Math.sin(a),
      0.585 * Math.cos(a),
      0,
      2.07 / petals,
      0.5,
      0.31,
    ).rotation.z = -a;
  }
  ball(q, heart, 0, 0, 0.19, 0.385, 0.385, 0.24, true);
  return q;
}

// Curved terracotta channel with a raised lower lip. Only the visible faces
// are drawn since each row sits on a solid, continuous roof.
function roofProfile() {
  const v: number[] = [],
    f: number[] = [];
  for (const [z, y] of [
    [-0.5, 0.5],
    [0.43, 0.5],
    [0.5, 0.15],
    [0.5, -0.5],
  ]) {
    for (const [x, h] of [
      [-0.5, -0.3],
      [-0.4, 0],
      [0, 0.18],
      [0.4, 0],
      [0.5, -0.3],
    ]) {
      const i = v.length / 3;
      v.push(x, y + h, z);
      if (i >= 5 && i % 5) f.push(i - 6, i - 1, i - 5, i - 5, i - 1, i);
    }
  }
  return profile(v, f);
}
const tileProfile = roofProfile();
export function shingle(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  side: number,
) {
  const tile = mesh(p, tileProfile, c, x, y, z);
  tile.scale.set(w, h, d);
  tile.rotation.y = side === 1 ? 0 : Math.PI;
  tile.rotation.x = side * 0.135;
}
