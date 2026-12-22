/* Runs the picture model off the main thread, so the app stays smooth. Pictures never leave the device:
   only the model itself is downloaded (once, then it's kept in the browser's cache). */
import {env, AutoTokenizer, CLIPTextModelWithProjection, CLIPVisionModelWithProjection, Tensor} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
env.allowLocalModels = false;
const SIZE = 256;
let vision = null, text = null, tok = null;
const once = {};
const load = (k, fn) => once[k] || (once[k] = fn().catch(e => { delete once[k]; throw e; }));

function unit(v) { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return Array.from(v, x => x / n); }

const jobs = {
  /* px: RGBA bytes of a SIZE x SIZE picture */
  async image({model, px}) {
    vision = await load('vision', () => CLIPVisionModelWithProjection.from_pretrained(model, {device: 'wasm', dtype: 'fp16'})); // the q8 vision file gives wrong results
    const n = SIZE * SIZE, f = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { f[i] = px[i * 4] / 255; f[n + i] = px[i * 4 + 1] / 255; f[2 * n + i] = px[i * 4 + 2] / 255; }
    const {image_embeds} = await vision({pixel_values: new Tensor('float32', f, [1, 3, SIZE, SIZE])});
    return unit(image_embeds.data);
  },
  async text({model, phrases}) {
    tok = await load('tok', () => AutoTokenizer.from_pretrained(model));
    text = await load('text', () => CLIPTextModelWithProjection.from_pretrained(model, {device: 'wasm', dtype: 'q8'}));
    const out = [];
    for (const p of phrases) {
      const {text_embeds} = await text(tok([p], {padding: 'max_length', truncation: true}));
      out.push(unit(text_embeds.data));
    }
    return out;
  }
};
let chain = Promise.resolve(); // one job at a time keeps memory low on phones
self.onmessage = e => {
  const {id, job, args} = e.data;
  chain = chain.then(() => jobs[job](args)).then(r => self.postMessage({id, r}), err => self.postMessage({id, err: String(err && err.message || err)}));
};
