export const MODELS = {
  bonsai: {name:'Bonsai Image · Ternary', repo:'prism-ml/bonsai-image-ternary-4B-mlx-2bit', size:'3.9 GB', license:'Apache-2.0', task:'image'},
  dreamlite: {name:'DreamLite', repo:'carlofkl/DreamLite-mobile', size:'3.6 GB', license:'CC BY-NC 4.0', task:'image'},
  wan: {name:'Wan 2.1 · 1.3B', repo:'Wan-AI/Wan2.1-T2V-1.3B-Diffusers', size:'6.7 GB', license:'Apache-2.0', task:'video'},
};
export const SIZES = [[512,512],[768,768],[1024,1024],[1024,576],[576,1024]];
// Wan works on dimensions divisible by 16 and frame counts of 4n+1.
export const VIDEO_SIZES = [[416,256],[256,416],[480,320],[320,480],[832,480],[480,832]];
export const VIDEO_FRAMES = [17,33,49,81];
export const VIDEO_FPS = 16;
export const WAN_LORA = 'Kijai/WanVideo_comfy';
export function validateOptions({prompt, model, size, steps, seed, frames, speed='standard'}) {
  if (!String(prompt||'').trim()) throw new Error('Enter a prompt.');
  if (!Object.hasOwn(MODELS, model)) throw new Error('Unknown model.');
  const video = MODELS[model].task==='video';
  const [width,height] = String(size).split('x').map(Number);
  if (!(video?VIDEO_SIZES:SIZES).some(([w,h])=>w===width&&h===height)) throw new Error('Unsupported size.');
  const n = Number(steps);
  if (!Number.isInteger(n)||n<1||n>(video?50:12)) throw new Error(video?'Video steps must be 1–50.':'Steps must be 1–12.');
  const s = String(seed??'').trim()==='' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(seed);
  if (!Number.isSafeInteger(s)||s<0||s>4294967295) throw new Error('Seed must be 0–4294967295.');
  const options = {prompt:String(prompt).trim(),model,width,height,num_inference_steps:n,seed:s};
  if (video) {
    const count=Number(frames);
    if (!VIDEO_FRAMES.includes(count)) throw new Error('Choose a supported frame count.');
    if (!['fast','standard'].includes(speed)) throw new Error('Unknown video mode.');
    return {...options,num_frames:count,fps:VIDEO_FPS,speed,guidance_scale:speed==='fast'?1:5};
  }
  return options;
}
