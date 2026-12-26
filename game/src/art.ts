import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export type Obj = T.Object3D;
export const PI = Math.PI,
  tau = 2 * PI,
  V = T.Vector3;
let seed = 821;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
export const pick = <T>(l: T[]) => l[Math.floor(rand() * l.length)];
export function put<M extends Obj>(p: Obj, o: M, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z);
  p.add(o);
  return o;
}
export const group = (p: Obj, x = 0, y = 0, z = 0) =>
  put(p, new T.Group(), x, y, z);
const materials = new Map<string, T.MeshLambertMaterial>();
export function mat(c: string) {
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }),
    );
  return materials.get(c)!;
}
const sphere = new T.SphereGeometry(1, 12, 9),
  bud = new T.SphereGeometry(1, 7, 5),
  cube = new T.BoxGeometry();
export function mesh(
  p: Obj,
  g: T.BufferGeometry,
  c: string | T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const o = put(p, new T.Mesh(g, typeof c == "string" ? mat(c) : c), x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function ball(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  low = false,
) {
  const o = mesh(p, low ? bud : sphere, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function box(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const o = mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube,
    c,
    x,
    y,
    z,
  );
  if (!r) o.scale.set(w, h, d);
  return o;
}
export function rod(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  b = r,
  n = 12,
) {
  return mesh(p, new T.CylinderGeometry(r, b, h, n), c, x, y, z);
}
export function line(
  p: Obj,
  c: string,
  a: number[],
  b: number[],
  r: number,
  s = r,
) {
  const v = new V(...b).sub(new V(...a)),
    o = rod(
      p,
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      s,
      v.length(),
      r,
      r < 0.035 ? 4 : 8,
    );
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize());
  return o;
}
export function tube(p: Obj, c: string, r: number, ...points: number[][]) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => new V(...a))),
      points.length * 3,
      r,
      7,
    ),
    c,
  );
}
export function ring(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  s: number,
  flat = true,
) {
  const o = mesh(p, new T.TorusGeometry(r, s, 7, 24), c, x, y, z);
  if (flat) o.rotation.x = PI / 2;
  return o;
}
export function lathe(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  profile: number[][],
  n = 24,
) {
  return mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      n,
    ),
    c,
    x,
    y,
    z,
  );
}
export function arch(
  p: Obj,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const r = w / 2,
    a = new T.Shape();
  a.moveTo(-r, 0);
  a.lineTo(r, 0);
  a.lineTo(r, h - r);
  a.absarc(0, h - r, r, 0, PI, false);
  a.closePath();
  return mesh(
    p,
    new T.ExtrudeGeometry(a, {
      depth: d,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 2,
    }),
    c,
    x,
    y,
    z,
  );
}
// Bake static model parts into a single indexed, vertex-painted draw call.
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
export function bake(p: Obj, shadow = true) {
  p.updateWorldMatrix(true, true);
  const inv = p.matrixWorld.clone().invert(),
    pos: number[] = [],
    norm: number[] = [],
    rgb: number[] = [],
    idx: number[] = [],
    parts: Obj[] = [];
  const v = new V(),
    n = new V(),
    m = new T.Matrix4(),
    nm = new T.Matrix3();
  p.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      !(o.material instanceof T.MeshLambertMaterial) ||
      o.material.vertexColors
    )
      return;
    m.multiplyMatrices(inv, o.matrixWorld);
    nm.getNormalMatrix(m);
    const g = o.geometry,
      a = g.attributes.position,
      b = g.attributes.normal,
      k = pos.length / 3,
      c = o.material.color;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(m);
      n.fromBufferAttribute(b, i).applyNormalMatrix(nm);
      pos.push(v.x, v.y, v.z);
      norm.push(n.x, n.y, n.z);
      const f = 0.935 + 0.065 * n.y;
      rgb.push(c.r * f, c.g * f, c.b * f);
    }
    if (g.index) for (const i of g.index.array) idx.push(k + i);
    else for (let i = 0; i < a.count; i++) idx.push(k + i);
    parts.push(o);
  });
  if (!parts.length) return;
  parts.forEach((o) => o.removeFromParent());
  const g = new T.BufferGeometry();
  for (const [key, a] of Object.entries({
    position: pos,
    normal: norm,
    color: rgb,
  }))
    g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  const out = mesh(p, g, paint);
  out.castShadow = shadow;
  return out;
}
export function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const shade = new T.MeshBasicMaterial({
  map: texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#452036a0");
    g.addColorStop(0.55, "#51293155");
    g.addColorStop(1, "#612c3100");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  transparent: true,
  depthWrite: false,
});
const plane = new T.PlaneGeometry(2, 2);
export function ao(p: Obj, x: number, z: number, w: number, d = w, y = 0.012) {
  const o = put(p, new T.Mesh(plane, shade), x, y, z);
  o.rotation.x = -PI / 2;
  o.scale.set(w, d, 1);
  return o;
}
export const cream = "#fff1cd",
  wood = "#a65e3c",
  dark = "#623637",
  gold = "#ffb039",
  leaf = "#569637",
  pink = "#ff6880",
  teal = "#42b6ab";
export function daisy(
  p: Obj,
  x: number,
  y: number,
  z: number,
  c: string,
  s: number,
) {
  const q = group(p, x, y, z);
  q.scale.setScalar(s);
  q.rotation.x = -0.45;
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    ball(
      q,
      c,
      0.56 * Math.sin(a),
      0.56 * Math.cos(a),
      0,
      0.34,
      0.51,
      0.21,
      true,
    ).rotation.z = -a;
  }
  ball(q, gold, 0, 0, 0.15, 0.42, 0.42, 0.27, true);
  return q;
}
export function pot(
  p: Obj,
  x: number,
  y: number,
  z: number,
  s = 1,
  c = "#dc7152",
) {
  const q = group(p, x, y, z);
  q.scale.setScalar(s);
  lathe(q, c, 0, 0, 0, [
    [0, 0],
    [0.16, 0],
    [0.22, 0.3],
    [0.24, 0.31],
    [0.24, 0.37],
    [0.19, 0.37],
    [0, 0.33],
  ]);
  ring(q, cream, 0, 0.27, 0, 0.21, 0.018);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      g = group(q);
    g.rotation.y = a;
    ball(
      g,
      i % 2 ? leaf : "#91c849",
      0.13,
      0.48,
      0,
      0.09,
      0.24,
      0.06,
    ).rotation.z = -0.9;
    if (i % 2) {
      line(g, leaf, [0, 0.35, 0], [0.16, 0.69, 0], 0.016);
      daisy(g, 0.16, 0.69, 0, i % 3 ? pink : cream, 0.12);
    }
  }
  return q;
}
