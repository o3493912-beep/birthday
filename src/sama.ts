import * as T from "three";
import {
  group,
  ball,
  box,
  rod,
  ring,
  lathe,
  ao,
  bake,
  tube,
  daisy,
  PI,
  cream,
  gold,
  pink,
  Obj,
} from "./art";
const hair = "#64302a",
  lock = "#833c27",
  skin = "#ffba90",
  brown = "#421e21",
  boot = "#9f4833",
  sock = "#fff9e5";
function ribbon(p: Obj, x: number, y: number, z: number, c: string) {
  const g = group(p, x, y, z);
  for (const s of [-1, 1]) {
    ball(g, c, s * 0.1, 0.03, 0, 0.108, 0.082, 0.055).rotation.z = s * 0.4;
    box(g, c, s * 0.065, -0.07, -0.01, 0.065, 0.18, 0.036, 0.016).rotation.z =
      s * 0.45;
  }
  ball(g, c, 0, 0, 0.03, 0.058);
  return g;
}
export function makeSama(color: string, look: Record<string, number> = {}) {
  const hair = ["#64302a", "#332331", "#c27c32", "#793e67"][look.dye || 0],
    lock = ["#833c27", "#493044", "#eda74f", "#ab5390"][look.dye || 0];
  const boot = ["#9f4833","#29877d","#fd8eac","#44406d","#fff9ee","#ce3040","#684432","#59b1db","#723470","#2e7152","#e49834","#292235"][look.shoe || 0],
    top = ["#fff9e5","#ffce56","#9fdef4","#efa1ca","#ab3653","#316457","#9877c5","#834539","#ddfaff","#e89632","#7a2140","#384990"][look.top || 0];
  const pants = look.cut === 1;
  if (look.fabric) color = ["", "#237890", "#d067a2", "#e7972c"][look.fabric];
  const root = new T.Group(),
    hips = group(root, 0, 0.56),
    body = group(hips),
    head = group(body, 0, 0.73);
  const skirt = group(body),
    face = group(head),
    eyes = group(head);
  ao(root, 0, 0, 0.53, 0.34);
  // Bell-shaped pinafore with scalloped lace, bib, shoulder straps and buttons
  if (!pants) {
    lathe(skirt, color, 0, 0, 0, [
      [0, -0.14],
      [0.335, -0.14],
      [0.332, -0.1],
      [0.3, 0],
      [0.21, 0.191],
      [0.185, 0.22],
      [0, 0.22],
    ]).scale.z = 0.86;
    ring(skirt, "#ffd896", 0, -0.094, 0, 0.332, 0.012).scale.y = 0.86;
    for (let i = 0; i < 28; i++)
      ball(
        skirt,
        cream,
        0.31 * Math.sin((i * PI) / 14),
        -0.14,
        0.264 * Math.cos((i * PI) / 14),
        0.04,
        0.032,
        0.04,
        true,
      );
  } else {
    rod(skirt, "#47678c", 0, 0.049, 0, 0.219, 0.179, 0.23).scale.z = 0.8;
  }
  ball(skirt, top, 0, 0.305, 0, 0.214, 0.235, 0.166);
  box(skirt, look.cut ? top : color, 0, 0.26, 0.127, 0.29, 0.235, 0.1, 0.036);
  for (const s of [-1, 1]) {
    tube(
      skirt,
      look.cut === 2 ? top : color,
      0.038,
      [s * 0.114, 0.293, 0.15],
      [s * 0.128, 0.444, 0.106],
      [s * 0.132, 0.485, 0],
      [s * 0.14, 0.4, -0.105],
      [s * 0.12, 0.17, -0.129],
    );
    ball(skirt, gold, s * 0.102, 0.332, 0.186, 0.029);
    ball(skirt, cream, s * 0.07, 0.437, 0.135, 0.086, 0.056, 0.044);
  }
  daisy(skirt, 0, 0.228, 0.19, cream, 0.061);
  // Face, swept bangs and loose curls
  ball(face, hair, 0, 0.093, -0.079, 0.475, 0.472, 0.445);
  ball(face, skin, 0, 0.018, 0.045, 0.428, 0.395, 0.397);
  for (const s of [-1, 1]) {
    ball(face, skin, s * 0.411, -0.05, 0.041, 0.077, 0.097, 0.063);
    ball(face, gold, s * 0.44, -0.126, 0.078, 0.033);
    ball(
      face,
      "#ff8977",
      s * 0.244,
      -0.103,
      0.349,
      0.076,
      0.034,
      0.02,
    ).rotation.y = s * 0.6;
    ball(
      eyes,
      "#fffefa",
      s * 0.156,
      -0.007,
      0.413,
      0.054,
      0.083,
      0.029,
    ).rotation.y = s * 0.32;
    ball(eyes, "#18121a", s * 0.154, -0.006, 0.439, 0.042, 0.058, 0.019);
    ball(eyes, "#fffaff", s * 0.145, 0.021, 0.457, 0.021);
    ball(eyes, cream, s * 0.177, -0.032, 0.441, 0.009);
    tube(
      eyes,
      brown,
      0.011,
      [s * 0.175, 0.043, 0.43],
      [s * 0.206, 0.044, 0.411],
      [s * 0.221, 0.063, 0.397],
    );
    tube(
      face,
      brown,
      0.014,
      [s * 0.094, 0.12, 0.419],
      [s * 0.146, 0.145, 0.399],
      [s * 0.207, 0.13, 0.376],
    );
    ball(face, lock, s * 0.368, 0.087, 0.204, 0.096, 0.225, 0.116).rotation.z =
      s * 0.14;
  }
  ball(face, "#ffa47a", 0, -0.068, 0.439, 0.032, 0.023, 0.017);
  tube(
    face,
    "#8c3830",
    0.011,
    [-0.068, -0.136, 0.405],
    [0, -0.164, 0.402],
    [0.068, -0.136, 0.405],
  );
  for (const [x, y, z, w, h, d, a] of [
    [-0.188, 0.29, 0.29, 0.29, 0.154, 0.155, 0.66],
    [-0.051, 0.344, 0.326, 0.25, 0.13, 0.132, 0.61],
    [0.236, 0.303, 0.271, 0.225, 0.14, 0.164, -0.86],
  ]) {
    ball(face, lock, x, y, z, w, h, d).rotation.z = a;
  }
  tube(
    face,
    "#ab5631",
    0.014,
    [-0.29, 0.218, 0.417],
    [-0.156, 0.298, 0.471],
    [-0.028, 0.412, 0.437],
  );
  daisy(face, 0.321, 0.262, 0.376, cream, 0.116).rotation.z = 0.15;
  if (!look.hat) ribbon(face, 0, 0.548, -0.064, pink).scale.setScalar(1.47);
  if (look.hair === 1) {
    for (const d of [-1, 1]) {
      ball(face, hair, d * 0.358, 0.39, -0.201, 0.211, 0.221, 0.216);
      ring(face, gold, d * 0.358, 0.374, -0.201, 0.211, 0.012);
    }
  }
  if (look.hair === 2) ball(face, hair, 0, -0.075, -0.188, 0.491, 0.406, 0.4);
  if (look.hat) {
    const c=["","#f7bb62","#66af9c","#b82a4a","#fff5df","#ec9baa","#a9e1fe","#6f413e","#957aca","#386449","#ff9467","#364577"][look.hat];
    ball(face, c, 0, 0.426, 0, 0.502, 0.091, 0.49);
    ball(face, c, 0, 0.473, 0, 0.465, 0.287, 0.454);
    ring(face, cream, 0, 0.448, 0, 0.476, 0.028);ball(face,cream,0,.78,0,.116);
    daisy(face, 0.23, 0.51, 0.348, cream, 0.101);
  }
  if (look.glasses) {
    for (const d of [-1, 1])
      ring(face, brown, d * 0.155, -0.021, 0.454, 0.128, 0.014, false);
    box(face, brown, 0, 0, 0.469, 0.068, 0.022, 0.018);
  }
  if (look.bag) {
    const c = look.bag === 1 ? "#ef994b" : "#e95684";
    tube(
      skirt,
      boot,
      0.022,
      [-0.17, 0.433, 0],
      [-0.073, 0.314, 0.201],
      [0.164, 0.091, 0.227],
      [0.29, 0.05, 0.162],
    );
    box(skirt, c, 0.264, 0.042, 0.197, 0.237, 0.23, 0.108, 0.052);
    box(skirt, c, 0.264, 0.094, 0.237, 0.241, 0.119, 0.059, 0.026);
    ball(skirt, gold, 0.264, 0.048, 0.274, 0.028);
  }
  if (!pants && (look.pattern || look.cut === 2))
    for (let i = 0; i < 12; i++)
      daisy(
        skirt,
        Math.sin((i * PI) / 6) * 0.331,
        -0.043,
        Math.cos((i * PI) / 6) * 0.286,
        cream,
        0.034,
      ).rotation.y = (i * PI) / 6;
  const scarf=["#c73e47","#dfa334","#fff6eb","#973569","#61cba4","#5aa4ca","#e99767","#9b4d2c","#a98cee","#2a6853","#f598bb","#303965"][look.scarf||0];
  ring(skirt,scarf,0,.448,0,.193,.061);
  box(skirt,scarf,-.104,.315,.207,.102,.29,.05,.023).rotation.z=-.25;
  box(skirt,cream,-.133,.21,.235,.098,.02,.009).rotation.z=-.25;
  bake(face);
  const tears=[-1,1].map(d=>ball(face,"#72dafa",d*.163,0,.435,.037,.068,.033));
  bake(eyes);
  bake(skirt);
  // Combed sections meet below the bow at the nape.
  const back = group(head);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = 0.038 + j * 0.089;
      tube(
        back,
        j % 2 ? hair : lock,
        0.061,
        [side * 0.025, 0.499, -0.217],
        [side * x, 0.372, -0.394 + j * 0.021],
        [side * (x + 0.04), 0.121, -0.474 + j * j * 0.012],
        [side * (x + 0.087), -0.082, -0.422 + j * j * 0.013],
        [side * 0.33, -0.183, -0.223],
      );
    }
  }
  ribbon(back, 0, 0.378, -0.447, pink).scale.setScalar(1.21);
  bake(back);
  const can = group(root, 0.275, 0.752, 0.409);
  lathe(can, "#38a99c", 0, -0.171, 0, [
    [0, 0],
    [0.228, 0],
    [0.189, 0.334],
    [0.115, 0.358],
    [0, 0.355],
  ]);
  ring(can, cream, 0, -0.119, 0, 0.221, 0.014);
  ring(can, "#2a817e", 0, 0.153, 0, 0.162, 0.032, false);
  tube(
    can,
    "#38a99c",
    0.044,
    [0, -0.061, 0.117],
    [0, 0.006, 0.317],
    [0, 0.144, 0.529],
  );
  rod(can, gold, 0, 0.16, 0.547, 0.107, 0.103, 0.042).rotation.x = 1.067;
  bake(can);
  const drops = Array.from({ length: 13 }, () =>
    ball(root, "#94e5ff", 0, 0, 0, 0.021, 0.049, 0.021, true),
  );
  const limbs = [-1, 1].map((s) => {
    const plait = group(head, s * 0.38, -0.045, -0.122);
    for (let i = 0; i < 3; i++)
      ball(
        plait,
        i % 2 ? hair : lock,
        s * (0.027 + i * 0.024),
        -0.085 - i * 0.122,
        0,
        0.14 - i * 0.014,
        0.163 - i * 0.013,
        0.155 - i * 0.011,
      ).rotation.z = s * (i % 2 ? -0.4 : 0.36);
    ball(plait, lock, s * 0.128, -0.515, 0, 0.084, 0.13, 0.095).rotation.z =
      s * 0.34;
    ribbon(plait, s * 0.098, -0.424, 0.068, pink).scale.setScalar(0.65);
    const arm = group(body, s * 0.228, 0.378),
      elbow = group(arm, 0, -0.211),
      leg = group(hips, s * 0.122),
      knee = group(leg, 0, -0.249);
    plait.visible = !look.hair;
    ball(arm, top, 0, -0.062, 0, 0.113, 0.145, 0.12);
    ring(arm, "#ffcb83", 0, -0.153, 0, 0.085, 0.017);
    rod(arm, top, 0, -0.164, 0, 0.071, 0.124, 0.066);
    ball(elbow, top, 0, -0.061, 0, 0.082, 0.13, 0.069);
    ball(elbow, skin, 0, -0.195, 0.005, 0.081, 0.096, 0.078);
    ball(elbow, skin, -s * 0.046, -0.173, 0.058, 0.038, 0.052, 0.04);
    rod(leg, pants ? "#47678c" : sock, 0, -0.13, 0, 0.106, 0.26, 0.084);
    ball(knee, pants ? "#47678c" : sock, 0, 0, 0, 0.085);
    rod(knee, pants ? "#47678c" : sock, 0, -0.127, 0, 0.083, 0.183, 0.078);
    ring(knee, sock, 0, -0.046, 0, 0.08, 0.013);
    rod(knee, boot, 0, -0.188, 0, 0.109, 0.15, 0.103);
    ring(knee, cream, 0, -0.133, 0, 0.104, 0.016);
    ball(knee, boot, 0, -0.221, 0.047, 0.115, 0.087, 0.153);
    ball(knee, "#572c28", 0, -0.278, 0.047, 0.116, 0.033, 0.154);
    ball(knee, gold, s * 0.1, -0.177, 0.048, 0.022);
    [plait, arm, elbow, leg, knee].forEach((o) => bake(o));
    return { s, arm, leg, knee, elbow, plait };
  });
  let phase = 0,
    move = 0,
    bend = 0,
    sit = 0,
    joy = 0,
    pour = 0,
    cook = 0,
    hold = 0,
    eat = 0,
    hungry = 0,
    sleep = 0,
    reach = 0;
  function animate(
    t: number,
    dt: number,
    speed: number,
    action: string,
    carrying = false,
  ) {
    const damp = (a: number, b: number, k = 10) =>
      T.MathUtils.damp(a, b, k, dt);
    tears.forEach((drop,j)=>{drop.visible=action==="dash";drop.position.y=-.086-((t*3+j*.4)%1)*.39});
    move = damp(move, Math.min(1, speed / 2.25));
    phase += speed * dt * (speed > 3 ? 3.35 : 4.15);
    bend = damp(bend, +(action === "pick"), 7);
    sit = damp(sit, +(action === "sit" || action === "eat"), 6);
    eat = damp(eat, +(action === "eat" || action === "bite"));
    hungry = damp(hungry, +(action === "hungry"));
    sleep = damp(sleep, +(action === "sleep"), 5);
    joy = damp(joy, +(action === "cheer"), 9);
    pour = damp(pour, +(action === "water"), 7);
    cook = damp(cook, +(action === "cook"), 7);
    hold = damp(hold, +carrying, 12);
    reach = damp(reach, +(action === "reach"));
    can.visible = pour > 0.012;
    can.scale.setScalar(pour);
    can.rotation.x = 0.85 * pour;
    drops.forEach((o, i) => {
      const f = (t * 1.8 + i / 13) % 1;
      o.visible = pour > 0.79;
      o.position.set(
        0.275 + 0.096 * Math.sin(i * 5) * f,
        0.476 - 0.295 * f * f,
        0.897 + f * 0.269,
      );
    });
    const breath = Math.sin(t * 2.7),
      step = Math.cos(phase) * move,
      run = Math.max(0, (speed - 2.5) / 2);
    hips.position.y =
      0.56 +
      0.008 * breath +
      0.049 * Math.abs(step) +
      (0.12 + .32 * Math.abs(Math.sin(t*5))) * joy -
      0.19 * bend -
      0.085 * sit;
    body.rotation.x =
      0.095 * move + 0.73 * bend + 0.246 * pour + 0.14 * cook - 0.12 * joy;
    body.rotation.y = 0.095 * step;
    if(action==="dash"){body.rotation.x+=.24;hips.position.y+=.12*Math.abs(step);body.rotation.z=.19*step}
    else body.rotation.z=0;
    head.rotation.y = -step * 0.14 + 0.08 * Math.sin(t * 1.42);
    head.rotation.z = 0.032 * Math.sin(t * 1.92) + joy * 0.18;
    head.rotation.x = 0.018 * breath - 0.073 * move;
    eyes.scale.y = 1 - Math.pow(Math.max(0, Math.cos(t * 1.94)), 340) * 0.96;
    const bite = eat * (0.5 + 0.5 * Math.sin(t * 5));
    eyes.scale.y *= 1 - 0.978 * sleep;
    head.rotation.x += bite * 0.17 + hungry * 0.34;
    body.rotation.x += hungry * 0.21;
    head.rotation.z += sleep * 0.15;
    skirt.rotation.x = -0.13 * move - 0.28 * sit;
    for (const { s, arm, elbow, leg, knee, plait } of limbs) {
      const swing = s * step,
        lift = Math.max(0, -s * Math.sin(phase)) * move;
      leg.rotation.x =
        -Math.asin(swing * 0.922) * (0.625 + 0.126 * run) -
        lift * 0.52 -
        0.94 * bend -
        1.43 * sit;
      knee.rotation.x = lift * (0.86 + 0.49 * run) + 1.27 * bend + 1.37 * sit;
      arm.rotation.z = s * (0.19 + 0.046 * breath + 0.14 * move + 2.22 * joy);
      arm.rotation.x =
        0.63 * swing -
        0.09 -
        0.51 * bend -
        0.55 * sit -
        (s === 1 ? 0.916 * pour + 1.42 * reach + 1.2 * cook : 0.34 * cook);
      arm.rotation.y = s === 1 ? cook * Math.sin(t * 8) * 0.41 : 0;
      elbow.rotation.x =
        -0.13 -
        0.55 * run -
        0.55 * bend -
        0.58 * sit -
        (s === 1 ? pour * 0.57 + cook * 0.686 : 0);
      arm.rotation.x += (-1.29 - arm.rotation.x) * hold;
      arm.rotation.z += (s * 0.021 - arm.rotation.z) * hold;
      elbow.rotation.x += (-0.54 - elbow.rotation.x) * hold;
      arm.rotation.x -=
        hungry * 0.79 + (s === 1 ? eat * 0.55 + bite * 0.42 : 0);
      arm.rotation.z -= s * (hungry * 0.59 + (s === 1 ? eat * 0.37 : 0));
      elbow.rotation.x -= hungry * 0.52 + (s === 1 ? bite * 1.55 : 0);
      plait.rotation.x = -0.42 * move + 0.19 * step + 0.25 * bend;
      plait.rotation.z =
        s * (0.09 + 0.055 * breath + 0.13 * Math.abs(step) + 0.35 * joy);
    }
  }
  return { root, animate };
}
