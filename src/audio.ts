import { s } from "./state";
import song from "./music.mp3?url";

let ac: AudioContext | undefined,
  music: GainNode,
  effects: GainNode,
  noise: AudioBuffer,
  playing = false;
export let audioError = false;
function fail(err: unknown) {
  console.warn(err);
  audioError = true;
  document.dispatchEvent(new Event("audio-error"));
}
async function start() {
  if (!ac) {
    const context = new AudioContext({ latencyHint: "interactive" });
    ac = context;
    music = ac.createGain();
    effects = ac.createGain();
    music.connect(ac.destination);
    effects.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    setVolume();
  }
  if (ac.state !== "running") await ac.resume();
  if (playing) return;
  playing = true;
  const clip = await fetch(song);
  if (!clip.ok) throw Error("تعذّر تحميل الموسيقى");
  const track = ac.createBufferSource();
  track.buffer = await ac.decodeAudioData(await clip.arrayBuffer());
  track.loop = true;
  track.connect(music);
  track.start();
}
function unlock() {
  if (!audioError && (!playing || ac?.state !== "running")) start().catch(fail);
}
for (const ev of ["pointerdown", "touchend", "keydown"])
  window.addEventListener(ev, unlock, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => {
  if (ac && document.hidden) ac.suspend().catch(fail);
  else if (ac) unlock();
});
export function setVolume() {
  if (!ac) return;
  music.gain.setTargetAtTime(s.music * 0.72, ac.currentTime, 0.034);
  effects.gain.setTargetAtTime(s.effects * 0.77, ac.currentTime, 0.02);
}
// Short shaped noise and pitch envelopes keep the effects small and footsteps varied.
export function fx(id: string) {
  if (!ac || !s.effects || document.hidden) return;
  const c = ac,
    t = c.currentTime;
  function burst(
    hz: number,
    end: number,
    len: number,
    level: number,
    at = 0,
    filter = false,
  ) {
    const src = filter ? c.createBufferSource() : c.createOscillator(),
      a = t + at,
      g = c.createGain();
    if (src instanceof OscillatorNode) {
      src.type = "sine";
      src.frequency.setValueAtTime(hz, a);
      src.frequency.exponentialRampToValueAtTime(end, a + len);
      src.connect(g);
    } else {
      src.buffer = noise;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 1.3;
      f.frequency.setValueAtTime(hz, a);
      f.frequency.exponentialRampToValueAtTime(end, a + len);
      src.connect(f);
      f.connect(g);
    }
    g.gain.setValueAtTime(0.00001, a);
    g.gain.exponentialRampToValueAtTime(level, a + Math.min(0.024, len * 0.13));
    g.gain.exponentialRampToValueAtTime(0.00001, a + len);
    g.connect(effects);
    src.start(a);
    src.stop(a + len + 0.02);
  }
  const dust = (hz: number, len: number, v: number, at = 0) =>
    burst(hz, hz * 0.62, len, v, at, true);
  const pop = (hz: number, len = 0.23, at = 0, v = 0.17) =>
    burst(hz, hz * 1.22, len, v, at);
  const r = 0.88 + Math.random() * 0.24;
  switch (id) {
    case "keyLow":
    case "keyMid":
    case "keyHigh": {
      const f = id === "keyLow" ? 329.63 : id === "keyMid" ? 440 : 587.33;
      burst(f, f, 0.46, 0.17);
      burst(f * 2, f * 2, 0.22, 0.038);
      break;
    }
    case "walk":
    case "run":
      dust((s.inside ? 630 : 1620) * r, 0.16, 0.13);
      burst(145 * r, 65, 0.122, 0.094);
      break;
    case "water":
    case "pour":
      for (let i = 0; i < 13; i++) {
        const f = 350 + Math.random() * 670;
        dust(f * 3, 0.22, 0.137, i * 0.049);
        pop(f, 0.15, i * 0.049, 0.036);
      }
      break;
    case "coffee":
      dust(620, 0.92, 0.29);
      burst(83, 113, 0.53, 0.079);
      dust(5200, 0.47, 0.137, 0.31);
      break;
    case "mix":
      for (let i = 0; i < 3; i++) dust(1220 * r, 0.17, 0.216, i * 0.08);
      pop(1280, 0.11, 0.2, 0.041);
      break;
    case "cut":
    case "plant":
    case "harvest":
    case "pick":
      dust(2880, 0.33, 0.23);
      burst(id === "plant" ? 142 : 385, 109, 0.17, 0.12);
      if (id === "harvest") pop(698, 0.23, 0.1);
      break;
    case "reward":
    case "unlock":
    case "bake":
    case "serve":
      pop(882, 0.41);
      burst(1780, 1740, 0.45, 0.064, 0.065);
      if (id === "unlock") burst(2460, 2450, 0.72, 0.04, 0.16);
      break;
    case "fridge":
    case "door":
    case "oven":
      burst(170, 88, 0.23, 0.24);
      burst(312, 459, 0.39, 0.042, 0.049);
      dust(id === "fridge" ? 2900 : 1000, 0.6, 0.27, 0.025);
      break;
    case "hungry":
      dust(180, 0.85, 0.095);
      burst(136, 58, 0.63, 0.13);
      burst(105, 72, 0.45, 0.09, 0.4);
      break;
    case "sleep":
      dust(610, 0.69, 0.055);
      burst(444, 222, 0.77, 0.03);
      break;
    case "eat":
      dust(1670, 0.15, 0.12);
      pop(372, 0.14, 0.09, 0.028);
      break;
    case "sit":
    case "stand":
    case "place":
      dust(664, 0.38, 0.26);
      burst(196, 81, 0.23, 0.18);
      break;
    case "customer":
      pop(493, 0.3);
      pop(669, 0.25, 0.13);
      break;
    case "open":
      pop(462, 0.22);
      break;
    case "close":
      burst(492, 247, 0.19, 0.09);
      break;
    case "error":
      burst(219, 161, 0.32, 0.17);
      break;
    default:
      pop(594 * r, 0.104, 0, 0.092);
  }
}
