// Plate illustrations share a ceramic rim, light direction and garnish.
const oval = (x: number, y: number, w: number, h: number, c: string, a = 0) =>
  '<ellipse cx="' +
  x +
  '" cy="' +
  y +
  '" rx="' +
  w +
  '" ry="' +
  h +
  '" fill="' +
  c +
  '" transform="rotate(' +
  a +
  " " +
  x +
  " " +
  y +
  ')"/>';
const red = "#e6533c",
  green = "#7eb646",
  toast = "#e29840",
  butter = "#ffce59",
  white = "#fffbea";
function veg(x: number, y: number) {
  return (
    oval(x, y, 10, 8, "#487d44") +
    oval(x - 4, y - 5, 6, 10, green, -35) +
    oval(x + 7, y - 2, 6, 10, "#a9ca47", 44) +
    oval(x, y + 1, 6, 6, red) +
    oval(x - 2, y - 2, 2, 1, "#ffb080")
  );
}
const bread = (x: number, y: number) =>
  oval(x, y, 22, 12, "#b45634", -22) +
  oval(x - 1, y - 4, 22, 12, toast, -22) +
  [-1, 0, 1]
    .map((i) => oval(x + i * 9, y - 6 - i * 3, 2, 6, "#ffd67f", 21))
    .join("");
const herbs = Array.from({ length: 12 }, (_, i) =>
  oval(
    60 + Math.sin(i * 3) * i * 1.85,
    39 + Math.cos(i * 2) * 12,
    2,
    1,
    green,
    i * 53,
  ),
).join("");
const egg =
  oval(55, 38, 22, 16, "#fffbf4", -12) +
  oval(58, 36, 11, 9, "#ffaf18") +
  oval(54, 33, 4, 2, "#ffe577", -16);
const fillings = [
  oval(49, 39, 26, 18, white) +
    oval(49, 39, 19, 12, "#e5c258") +
    oval(49, 39, 14, 9, white) +
    herbs +
    bread(82, 33) +
    [36, 48, 59].map((x) => oval(x, 53, 5, 4, "#3c4540")).join(""),
  bread(73, 44) + egg + veg(31, 40),
  bread(48, 48) + veg(70, 43) + egg + veg(87, 34) + oval(34, 29, 9, 6, butter),
  Array.from({ length: 9 }, (_, i) =>
    veg(60 + Math.sin(i * 2.4) * 27, 37 + Math.cos(i * 2.4) * 14),
  ).join("") + herbs,
  oval(60, 43, 36, 22, "#429e90") +
    oval(60, 37, 35, 18, "#f8fcda") +
    oval(60, 37, 32, 15, "#dc673e") +
    herbs +
    veg(40, 38) +
    veg(72, 34) +
    oval(58, 44, 8, 5, toast),
  '<path fill="#ee8043" d="M38 38L19 25V51Z"/>' +
    oval(62, 40, 31, 16, "#bc5037") +
    oval(62, 36, 32, 15, "#eb8252") +
    [0, 1, 2].map((i) => oval(46 + i * 10, 36, 2, 11, "#ffd180", 22)).join("") +
    oval(82, 34, 3, 3, "#392944") +
    veg(49, 56),
  oval(60, 45, 33, 22, "#208983") +
    oval(60, 36, 34, 20, white) +
    oval(60, 36, 30, 16, "#eb9635") +
    oval(60, 36, 24, 12, "#ffbd56") +
    herbs,
  '<path fill="#ba6537" d="M24 48L59 17L96 47L93 56H26Z"/><path fill="#83ad47" d="M22 46L59 21L97 44L82 51L58 48L36 53Z"/><path fill="#ffcd35" d="M23 41L59 16L96 40L77 54L62 42L43 51Z"/><path fill="#f6ae59" stroke="#cb743a" stroke-width="3" d="M25 39L59 12L95 38Z"/>' +
    veg(85, 48),
  oval(60, 42, 33, 19, red) +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<ellipse fill="none" stroke="#ffcb62" stroke-width="4" cx="' +
        (60 + Math.sin(i) * 14) +
        '" cy="' +
        (38 + Math.cos(i) * 9) +
        '" rx="13" ry="7"/>',
    ).join("") +
    veg(60, 34),
];
export const foodPicture = (i: number) =>
  '<svg aria-hidden="true" viewBox="0 0 120 84" width="108">' +
  oval(60, 50, 52, 30, "#bea38b") +
  oval(60, 45, 53, 31, "#fffdf7") +
  oval(60, 44, 49, 27, "#79c5b7") +
  oval(60, 44, 46, 25, "#fffef8") +
  oval(60, 44, 40, 22, "#e7ece5") +
  fillings[i] +
  "</svg>";
