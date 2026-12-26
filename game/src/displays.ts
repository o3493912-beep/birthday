import { add, type Area } from "./world";
import {
  group,
  rod,
  box,
  ring,
  ball,
  cream,
  teal,
  pink,
  gold,
  bake,
  pot,
  daisy,
  ao,
  PI,
} from "./art";
import { makeSama } from "./sama";
const colors = [pink, teal, "#ae88dc"];
export function displays(a: Area, place: string) {
  const garden = place === "orchard",
    fashion = place === "boutique";
  const labels: Record<string, string[]> = {
    orchard: ["قطف الورد", "قطف التوليب", "قطف دوّار الشمس"],
    craft: ["إكليل الورد", "بطاقة توليب", "سلة الشمس"],
    studio: ["صباغة", "تطريز", "تفصيل"],
    boutique: ["تسريحات", "ملابس", "إكسسوارات"],
  };
  if (!labels[place]) return;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.45,
      z = i === 1 ? -2.39 : -0.99,
      c = colors[i],
      g = group(a.root, x, 0, z);
    ao(g, 0, 0, 1.68, 1.58);
    rod(g, c, 0, 0.23, 0, 1.07, 0.46);
    ring(g, gold, 0, 0.12, 0, 1.07, 0.026);
    rod(g, cream, 0, 0.47, 0, 1.12, 0.09);
    for (let j = 0; j < 14; j++)
      daisy(
        g,
        Math.sin((j * PI) / 7) * 1.075,
        0.31,
        Math.cos((j * PI) / 7) * 1.075,
        cream,
        0.092,
      ).rotation.y = (j * PI) / 7;
    if (fashion) {
      const model = makeSama(c, {
        hair: i,
        hat: i === 2 ? 1 : 0,
        cut: i === 1 ? 1 : 0,
        bag: i,
        dye: i,
      });
      model.root.position.y = 0.52;
      g.add(model.root);
    } else if (garden) {
      for (let j = 0; j < 24; j++) {
        const x = 0.165 * Math.sqrt(j) * Math.sin(j * 2.4),
          z = 0.165 * Math.sqrt(j) * Math.cos(j * 2.4),
          h = 1.42 - 0.023 * j + i * 0.16;
        rod(g, "#519041", x, (h + 0.5) / 2, z, 0.02, h - 0.5);
        ball(
          g,
          "#8abb54",
          x + 0.069,
          h - 0.19,
          z,
          0.097,
          0.047,
          0.047,
        ).rotation.z = 0.5;
        if (i === 1) ball(g, pink, x, h, z, 0.118, 0.175, 0.123);
        else
          daisy(g, x, h, z, i ? gold : "#e23b66", i ? 0.19 : 0.142).rotation.x =
            -0.45;
      }
    } else
      for (let j = -1; j <= 1; j++) {
        const y = 0.85 + 0.12 * (1 - Math.abs(j));
        if (place === "studio") {
          rod(g, colors[j + 1], j * 0.47, y, 0, 0.207, (y - 0.5) * 2);
          for (const h of [0.54, 2 * y - 0.54])
            rod(g, gold, j * 0.47, h, 0, 0.24, 0.063);
          for (let h = 0.6; h < 2 * y - 0.57; h += 0.085)
            ring(g, cream, j * 0.47, h, 0, 0.209, 0.008);
        } else {
          box(
            g,
            colors[j + 1],
            j * 0.53,
            y - 0.08,
            0,
            0.51,
            2 * (y - 0.58),
            0.52,
            0.045,
          );
          box(g, gold, j * 0.53, y - 0.08, 0, 0.084, 2 * (y - 0.57), 0.533);
          daisy(g, j * 0.53, y, 0.28, cream, 0.129);
        }
      }
    bake(g);
    add(a, g, "display" + i, labels[place][i], x, z, 2.2, 2.2);
  }
  const trim = group(a.root);
  for (const d of [-1, 1]) {
    for (const z of [-3.33, 1.9, 3.1])
      pot(trim, d * 4.97, 0, z, 1.64, colors[d + 1]);
    for (let j = 0; j < 9; j++)
      daisy(
        trim,
        d * j * 0.58,
        3.01 - 0.4 * Math.sin(j * 0.4),
        -3.69,
        colors[j % 3],
        0.181,
      );
  }
  bake(trim);
}
