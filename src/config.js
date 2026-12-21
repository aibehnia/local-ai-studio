export const MODELS = {
  bonsai: {name:'Bonsai Image · Ternary', repo:'prism-ml/bonsai-image-ternary-4B-mlx-2bit', size:'3.9 GB', license:'Apache-2.0'},
  dreamlite: {name:'DreamLite', repo:'carlofkl/DreamLite-mobile', size:'3.6 GB', license:'CC BY-NC 4.0'},
};
export const SIZES = [[512,512],[768,768],[1024,1024],[1024,576],[576,1024]];
export function validateOptions({prompt, model, size, steps, seed}) {
  if (!String(prompt).trim()) throw new Error('Enter a prompt.');
  if (!Object.hasOwn(MODELS, model)) throw new Error('Unknown model.');
  const [width,height] = String(size).split('x').map(Number);
  if (!SIZES.some(([w,h])=>w===width&&h===height)) throw new Error('Unsupported size.');
  const n = Number(steps);
  if (!Number.isInteger(n)||n<1||n>12) throw new Error('Steps must be 1–12.');
  const s = String(seed).trim()==='' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(seed);
  if (!Number.isSafeInteger(s)||s<0||s>4294967295) throw new Error('Seed must be 0–4294967295.');
  return {prompt:String(prompt).trim(),model,width,height,num_inference_steps:n,seed:s};
}
