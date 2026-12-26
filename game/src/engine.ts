import { s } from "./state";
import * as T from "three";
export const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(44, 1, 0.06, 80);
const light = new T.HemisphereLight(0xfff9ec, 0xffdfdf, 1.67),
  sun = new T.DirectionalLight(0xfff2d9, 2.08);
sun.position.set(-7, 12, 6);
sun.castShadow = true;
const mobile = matchMedia("(pointer:coarse)").matches;
const size = mobile ? 1024 : 2048;
sun.shadow.mapSize.set(size, size);
Object.assign(sun.shadow.camera, {
  left: -13,
  right: 13,
  bottom: -13,
  top: 13,
  near: 0.1,
  far: 39,
});
sun.shadow.normalBias = 0.023;
sun.shadow.bias = -0.00032;
sun.shadow.radius = 2.5;
scene.add(sun, light);
scene.background = new T.Color("#9fe4f6");
scene.fog = new T.FogExp2("#fff2da", 0.022);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.shadowMap.enabled = s.quality !== 0;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [1, mobile ? 1.28 : 1.6, 1.85][s.quality]),
  );
  renderer.setSize(innerWidth, innerHeight);
}
window.addEventListener("resize", resize);
resize();
export const quality = resize;
const bulb = new T.PointLight(0xffad4d, 6, 5);
scene.add(bulb);
const sky = new T.Color("#98ddfa"),
  night = new T.Color("#554980"),
  garden = new T.Color("#9bce75");
export function lighting(
  minutes: number,
  indoors: boolean,
  lamp: boolean,
  x: number,
  z: number,
) {
  const day = T.MathUtils.smoothstep(
    Math.cos(((minutes - 750) * Math.PI) / 720),
    -0.27,
    0.22,
  );
  light.intensity = (indoors ? 1.36 : 0.84) + 0.89 * day;
  light.color.set("#b1b2ff").lerp(new T.Color("#fff9ec"), day);
  sun.intensity = (indoors ? 1.11 : 0.42) + day * (indoors ? 0.68 : 1.53);
  (scene.background as T.Color).copy(night).lerp(indoors ? garden : sky, day);
  scene.fog!.color.copy(night).lerp(new T.Color("#ffeed8"), day);
  bulb.position.set(x, 1.52, z + 0.13);
  bulb.intensity = indoors && lamp ? 4 : 0;
}
export function draw() {
  renderer.render(scene, camera);
}
