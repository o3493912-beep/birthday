import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
const result = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: 2000000,
    rolldownOptions: { output: { codeSplitting: false } },
    chunkSizeWarningLimit: 2000,
  },
});
const files = result.output;
const js = files.filter((f) => f.type === "chunk");
if (js.length !== 1 || js[0].imports.length)
  throw Error("Expected a self-contained bundle");
const css = files.find((f) => f.fileName.endsWith(".css")).source;
const notices = await Promise.all(
  ["three", "tajawal"].map((k) =>
    readFile("public/licenses/" + k + ".txt", "utf8"),
  ),
);
const html = await readFile("index.html", "utf8");
const bundle = html
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    /<script[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      js[0].code.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace("</body>", () => "<!--" + notices.join("\n") + "--></body>");
await writeFile("My Little World.html", bundle);