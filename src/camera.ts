import * as T from "three";
import { camera } from "./engine";
import { keys } from "./controller";
import { Area } from "./world";
// Keep a translucent silhouette while the camera crosses a wall or the roof.
const ghost = new T.MeshLambertMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.08,
  side: T.FrontSide,
  depthWrite: false,
});
const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp;
export class Follow {
  angle = 0.16;
  yaw = 0.16;
  elevation = 0.365;
  pitch = 0.365;
  zoom = 9.75;
  radius = 9.75;
  center = new T.Vector3();
  reset(home: boolean) {
    this.angle = home ? -0.08 : 0.16;
    this.elevation = home ? 0.58 : 0.365;
    this.zoom = home ? 9.12 : 9.75;
  }
  update(
    dt: number,
    pos: T.Vector3,
    a: Area,
    walls: T.Group[],
    editing: boolean,
    fitting = false,
    wallPreview = false,
  ) {
    const inside = !!walls.length || !!a.plaza;
    this.angle += dt * 1.84 * (+keys.has("q") - +keys.has("e"));
    this.elevation = clamp(this.elevation, 0.21, 1.22);
    this.zoom = clamp(this.zoom, 3.6, 12.8);
    this.yaw = damp(this.yaw, this.angle, 14, dt);
    this.center.lerp(
      editing ? new T.Vector3(0, 0, a.expanded ? 1.5 : 0) : pos,
      1 - Math.exp(-dt * 9),
    );
    this.center.y = editing ? 0 : fitting ? 0.97 : 1.17;
    if (fitting) {
      const side = innerHeight <= 540 && innerWidth > innerHeight;
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        side ? -innerWidth * 0.19 : 0,
        side ? 0 : innerHeight * 0.156,
        innerWidth,
        innerHeight,
      );
    } else if (camera.view?.enabled) camera.clearViewOffset();
    const u = Math.sin(this.yaw),
      v = Math.cos(this.yaw);
    // Lift the camera above the eaves when looking away from the cottage.
    let pitch = this.elevation;
    if (!inside) {
      const ray = new T.Ray(this.center, new T.Vector3(u, 0, v));
      const hit = ray.intersectBox(
        new T.Box3(new T.Vector3(-6, 0, -5.62), new T.Vector3(3, 6, 0.69)),
        new T.Vector3(),
      );
      if (hit)
        pitch = Math.max(
          pitch,
          Math.atan2(4.87, Math.max(0.12, hit.distanceTo(this.center) - 0.21)),
        );
    }
    // Raise the sightline over tall furnishings. Keep every indoor mesh visible.
    if (inside && !editing && !fitting)
      for (const o of a.walls) {
        const dx = o.x - pos.x,
          dz = o.z - pos.z,
          depth = dx * u + dz * v;
        if (
          depth <= 0 ||
          depth > this.radius ||
          Math.abs(dx * v - dz * u) >
            (Math.abs(v) * o.w + Math.abs(u) * o.d) / 2 + 0.13
        )
          continue;
        const h = o.id.startsWith("gate-")||o.id==="beacon"||o.id.startsWith("build:")?4.4:
          ["closet", "fridge", "sink", "clock", "shelf"].includes(o.id) ||
          o.id.startsWith("display")
            ? 2.8
            : o.id === "machine"
              ? 2.05
              : 1.25;
        pitch = Math.max(
          pitch,
          Math.atan2(
            h - 1,
            Math.max(
              0.12,
              depth - (Math.abs(u) * o.w + Math.abs(v) * o.d) * 0.5,
            ),
          ),
        );
      }
    this.pitch = damp(
      this.pitch,
      wallPreview ? 0.38 : editing ? 1.21 : Math.min(1.24, pitch),
      12,
      dt,
    );
    const venue = inside && a.things.some((o) => o.id === "machine");
    this.radius = damp(
      this.radius,
      editing
        ? wallPreview
          ? Math.max(10, 8 / camera.aspect)
          : a.expanded
            ? Math.max(18.5, 21.5 / camera.aspect)
            : Math.max(13.1, 15 / camera.aspect)
        : fitting
          ? 5.7
          : this.zoom *
            Math.max(1, Math.min(venue ? 1.59 : 1.32, 1.22 / camera.aspect)),
      12,
      dt,
    );
    const r = this.radius * Math.cos(this.pitch);
    camera.position
      .set(u * r, this.radius * Math.sin(this.pitch), v * r)
      .add(this.center);
    camera.lookAt(this.center);
    camera.updateMatrixWorld();
    for (const wall of walls)
      wall.visible =
        (!editing || wallPreview) &&
        wall.position.x * u + wall.position.z * v < 0.21;
    for (const o of a.walls) {
      if (!inside && !o.id && o.w < 2) {
        const dx = o.x - this.center.x,
          dz = o.z - this.center.z,
          t = dx * u + dz * v;
        o.node.visible = !(
          t > 0 &&
          t < r + 2 &&
          Math.abs(dx * v - dz * u) < (2.46 * o.w) / 0.82 + 0.24 &&
          this.center.y + Math.min(t, r) * Math.tan(this.pitch) <
            (5.6 * o.w) / 0.82
        );
      }
      if (!inside && o.id === "door") {
        const toward = pos
          .clone()
          .add(new T.Vector3(0, 0.72, 0))
          .sub(camera.position);
        const ray = new T.Ray(camera.position, toward.clone().normalize());
        const blocked = (
          x: number,
          z: number,
          X: number,
          Z: number,
          y: number,
          h: number,
        ) => {
          const hit = ray.intersectBox(
            new T.Box3(new T.Vector3(x, y, z), new T.Vector3(X, h, Z)),
            new T.Vector3(),
          );
          return (
            !!hit && hit.distanceTo(camera.position) < toward.length() - 0.06
          );
        };
        const obscure =
          blocked(-5.57, -5.23, 2.57, 0.18, 0, 3.2) ||
          blocked(-6.1, -5.82, 3.1, 0.92, 2.7, 5.62) ||
          blocked(-3.25, -0.51, 0.25, 1.38, 2.65, 4.91);
        const model = o.node.children.find(
          (o) => o instanceof T.Mesh && o.material.vertexColors,
        ) as T.Mesh;
        model.userData.solid ??= model.material;
        model.material = obscure ? ghost : model.userData.solid;
      }
    }
  }
}
