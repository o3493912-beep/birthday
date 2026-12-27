import { build } from "vite";
import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
const script = `
import {shopScene,shopAction,updateOrders} from '/src/shops.ts'
import {Follow} from '/src/camera.ts'
import {scene,renderer,lighting,draw} from '/src/engine.ts'
import {s,save} from '/src/state.ts'
import {hud,closeMenu} from '/src/ui.ts'
import {makeSama} from '/src/sama.ts'
import {route} from '/src/controller.ts'
s.money=150
s.inside=true
s.place='cafe'
s.unlocked.cafe=true
s.unlocked.dessert=true
s.bag={Cupcake:1,Cookies:1,Donut:1,Pastry:1,'Carrot cake':1,'Honey cake':1,'Chocolate cake':1,'Strawberry cake':1,Pancakes:1,'Berry pancakes':1,'Chocolate pancakes':1,Tulip:1}
const cam=new Follow()
const sama=makeSama('#cf3f47')
sama.root.position.set(0,0,2.38)
sama.root.rotation.y=Math.PI
sama.animate(1,.1,0,'')
scene.add(sama.root)
let state,t=0
function render(){
if(state){
 state.a.root.traverse(o=>{if(o.material?.vertexColors)o.geometry.dispose()})
 state.a.root.removeFromParent()
}
state=shopScene(s.place)
scene.add(state.a.root)
cam.reset(true)
cam.update(2,sama.root.position,state.a,state.walls,false)
lighting(740,true,false,0,0)
state.a.tick(t);state.a.tick(t+=6);updateOrders()
draw()
hud()
for(const o of state.a.things)if(!route(state.a,true,sama.root.position,o,o))throw Error('No path to '+o.id)
}
function run(key){
if(key==='screen'){render();return} if(key==='close')closeMenu()
else if(key==='dessert'){s.place='dessert';closeMenu();render()}
else if(key==='next'){state.a.tick(t+=5);state.a.tick(t+=6)}
else shopAction(key,()=>{},render,id=>run('visit:'+id))
state.a.tick(t);updateOrders();draw();hud()
save()
}
document.getElementById('ui').addEventListener('click',e=>{const key=e.target.closest('[data-do]')?.dataset.do;if(key)run(key)})
render()
window.report=()=>({...s,metrics:renderer.info.render})
window.run=run
window.ready=true
`;
const x = await build({
  configFile: false,
  plugins: [
    {
      name: "harness",
      enforce: "pre",
      resolveId(id) {
        if (id === "entry") return id;
        if (id === "./audio" && !existsSync("src/music.mp3")) return "silent";
      },
      load(id) {
        if (id === "entry") return script;
        if (id === "silent") return "export function fx(){}";
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: 100000,
    rolldownOptions: { input: "entry", output: { codeSplitting: false } },
  },
});
const html =
  '<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
  x.output.find((f) => f.fileName.endsWith("css")).source +
  '</style></head><body><div id="ui"></div><script type="module">' +
  x.output.find((f) => f.type === "chunk").code +
  "</script></body></html>";
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 393, height: 852 },
  isMobile: true,
  hasTouch: true,
});
p.setDefaultTimeout(4500);
const messages = [];
p.on("pageerror", (e) => {
  messages.push(e.message);
  console.log(e);
});
await p.route("http://localhost:5899/**", (r) =>
  r.fulfill({ body: html, contentType: "text/html" }),
);
await p.goto("http://localhost:5899/");
await p.waitForFunction(() => window.ready);
const report = () => p.evaluate(() => window.report());
const run = (k) => p.evaluate((key) => window.run(key), k);
const tap = async (id) => {
  await p.locator('[data-do="biz:' + id + '"]').tap();
};
const shot = async (name) => {
  await p.waitForTimeout(300);
  await p.screenshot({ path: "previews/vendor-" + name + ".png" });
};
await shot("cafe");
await p.setViewportSize({ width: 852, height: 393 });
await p.waitForTimeout(200);
await run("screen");
await shot("landscape");
await p.setViewportSize({ width: 393, height: 852 });
await p.waitForTimeout(200);
await run("screen");
console.log((await report()).metrics);
for (const [i, steps] of [
  "010",
  "112",
  "021",
  "210",
  "003",
  "015",
  "024",
  "304",
].entries()) {
  const seat = i % 2;
  await run("order:" + seat);
  for (const n of steps) await tap("step" + n);
  if (i === 0) await shot("make");
  if (i === 2) await shot("mocha");
  await tap(i === 3 ? "flower" : "serve");
  await run("order:" + seat);
  const data = await report();
  assert.equal(data.done.drinks, i + 1);
  assert.equal(data.business["coffeeStars" + seat], 5);
  await run("next");
}
await run("visit:manage");
await p.fill("#shop-name", "مقهى النجوم");
await tap("name");
await tap("upgrade");
await tap("upgrade");
await shot("manage");
assert.equal((await report()).cafeName, "مقهى النجوم");
assert.equal((await report()).business.machine, 2);
await tap("rose");
assert.equal((await report()).business.roseAt, 10);
await tap("theme1");
await run("order:0");
await tap("step1");
for (const n of "010") await tap("step" + n);
await tap("serve");
await run("order:0");
assert.equal((await report()).business.coffeeStars0, 4);
await run("next");
await run("order:0");
for (const n of "016") await tap("step" + n);
await tap("serve");
await run("order:0");
assert.equal((await report()).business.coffeeStars0, 5);
assert.equal((await report()).done.drinks, 10);
await run("dessert");
await shot("dessert");
for (let i = 0; i < 11; i++) {
  await run("order:" + (i % 2));
  if (!i) await shot("sweets");
  await tap("pack");
  await run("order:" + (i % 2));
  assert.equal((await report()).done.desserts, i + 1);
  await run("next");
}
await run("visit:manage");
await tap("oven");
assert.equal((await report()).business.oven, 1);
await tap("theme2");
assert.equal((await report()).business.glaze, 2);
assert.equal((await report()).business.apron, 1);
assert.deepEqual(messages, []);
console.log("Verified all 9 drinks and 11 dessert sales");
await b.close();
