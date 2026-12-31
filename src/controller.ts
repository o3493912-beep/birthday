import * as T from "three";
import { Area, Thing } from "./world";
export const stick = new T.Vector2();
export const keys = new Set<string>();
export const dist = (x: number, z: number, o: Thing) =>
  Math.hypot(
    Math.max(0, Math.abs(x - o.x) - o.w / 2),
    Math.max(0, Math.abs(z - o.z) - o.d / 2),
  );
export type Point = { x: number; z: number };
export function free(
  a: Area,
  inside: boolean,
  x: number,
  z: number,
  margin = 0.29,
) {
  if (
    inside
      ? Math.abs(x) > (a.expanded ? 7.96 : 5.46) - margin ||
        z < -3.89 + margin ||
        z > (a.expanded ? 6.89 : 3.89) - margin
      : x < -6.91 + margin ||
        x > 8.81 - margin ||
        z < -6.78 + margin ||
        z > 18.83 - margin
  )
    return false;
  return !a.walls.some((o) => dist(x, z, o) < margin);
}
export function close(o: Thing, pos: Point) {
  return dist(pos.x, pos.z, o) < (o.reach ?? 1);
}
// Breadth-first search on the walkable floor. Collapse visible segments before following them.
export function route(
  a: Area,
  inside: boolean,
  start: Point,
  target: Point,
  thing?: Thing,
) {
  type Step = Point & { prev?: Step };
  const queue: Step[] = [start],
    seen = new Set<number>();
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i];
    if (
      thing
        ? dist(q.x, q.z, thing) < 0.83
        : Math.hypot(q.x - target.x, q.z - target.z) < 0.19
    ) {
      const result: Point[] = [];
      let s: Step | undefined = q;
      while (s?.prev) {
        result.push(s);
        s = s.prev;
      }
      const simple: Point[] = [];
      let prev = start;
      while (result.length) {
        const j = result.findIndex((p) => {
          const steps = Math.ceil(
            Math.hypot(p.x - prev.x, p.z - prev.z) / 0.097,
          );
          for (let k = 1; k < steps; k++)
            if (
              !free(
                a,
                inside,
                prev.x + ((p.x - prev.x) * k) / steps,
                prev.z + ((p.z - prev.z) * k) / steps,
              )
            )
              return false;
          return true;
        });
        prev = result[j < 0 ? result.length - 1 : j];
        simple.push(prev);
        result.length = Math.max(0, j);
      }
      return simple;
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = q.x + dx * 0.2,
        z = q.z + dz * 0.2,
        key = Math.round(x * 5) * 1000 + Math.round(z * 5);
      if (!seen.has(key) && free(a, inside, x, z, 0.308)) {
        seen.add(key);
        queue.push({ x, z, prev: q });
      }
    }
  }
  return null;
}
export class Walker {
  path: Point[] = [];
  target?: Thing;
  velocity = new T.Vector3();
  cancel() {
    this.path = [];
    this.target = undefined;
  }
  update(
    dt: number,
    root: T.Group,
    a: Area,
    inside: boolean,
    yaw: number,
    interact: (o: Thing) => void, sprint=false,
  ) {
    const p = root.position,
      down = (x: string) => +keys.has(x);
    const dir = new T.Vector3(
      down("d") + down("arrowright") - down("a") - down("arrowleft"),
      0,
      down("s") + down("arrowdown") - down("w") - down("arrowup"),
    );
    dir.x += stick.x;
    dir.z += stick.y;
    const manual = dir.lengthSq() > 0;
    if (manual) {
      this.cancel();
      dir.applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    } else {
      while (
        this.path.length &&
        Math.hypot(this.path[0].x - p.x, this.path[0].z - p.z) < 0.092
      )
        this.path.shift();
      if (this.path.length)
        dir.set(this.path[0].x - p.x, 0, this.path[0].z - p.z);
      else if (this.target) {
        const o = this.target;
        this.cancel();
        if (close(o, p)) interact(o);
      }
    }
    const max = sprint?5.4:keys.has("shift") ? 4.36 : 2.52;
    const pace = manual
      ? stick.lengthSq()
        ? Math.min(4.36, 0.45 + stick.length() * 3.91)
        : max
      : Math.min(max, dir.length() / dt);
    dir.normalize().multiplyScalar(pace);
    this.velocity.lerp(dir, 1 - Math.exp(-dt * (manual ? 15 : 29)));
    const before = p.clone(),
      steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) {
      const x = p.x + (this.velocity.x * dt) / steps,
        z = p.z + (this.velocity.z * dt) / steps;
      if (free(a, inside, x, p.z)) p.x = x;
      if (free(a, inside, p.x, z)) p.z = z;
    }
    const speed = before.distanceTo(p) / dt;
    if (speed > 0.08)
      turn(root, Math.atan2(p.x - before.x, p.z - before.z), dt);
    return speed;
  }
}
export function turn(o: T.Object3D, angle: number, dt: number) {
  const d = angle - o.rotation.y;
  o.rotation.y +=
    Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 14));
}
