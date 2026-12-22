import {MODELS,WAN_LORA} from './config.js';

/** Use the upstream browser API; keep video-specific operations out of image pipelines. */
export async function loadPipeline(engine, model, {memory=true,speed='standard',progress}={}) {
  const m=MODELS[model], video=m.task==='video';
  const Pipeline=video?engine.WanPipeline:engine.DiffusionPipeline;
  if(!Pipeline)throw new Error('The installed Diffusers.js version does not support this model.');
  const result=await Pipeline.checkAvailability(m.repo);
  if(!result.ok)throw new Error(result.reason||'Model cannot run on this device.');
  let pipe;
  try {
    pipe=await Pipeline.from_pretrained(m.repo,{
      ...(memory?{device_map:'cpu'}:{}),progress_callback:progress
    });
    if(video&&speed==='fast')await pipe.load_lora_weights(WAN_LORA);
    if(memory)pipe.enable_model_cpu_offload();
    return pipe;
  } catch(error) {
    if(pipe) await pipe.dispose().catch(()=>{});
    throw error;
  }
}

export async function generateMedia(engine,pipe,opts,progress,stage=()=>{}) {
  const video=MODELS[opts.model].task==='video';
  const common={prompt:opts.prompt,width:opts.width,height:opts.height,
    num_inference_steps:opts.num_inference_steps,
    generator:new engine.Generator().manual_seed(opts.seed),progress_callback:progress};
  if(video) {
    const {frames}=await pipe({...common,num_frames:opts.num_frames,guidance_scale:opts.guidance_scale});
    const sequence=frames?.[0];
    if(!sequence?.length)throw new Error('Wan returned no video frames.');
    stage('encoding');
    const blob=await engine.export_to_video(sequence,undefined,opts.fps);
    return {kind:'video',blob,width:sequence[0].width??opts.width,height:sequence[0].height??opts.height,frames:sequence.length,fps:opts.fps,duration:sequence.length/opts.fps};
  }
  const {images}=await pipe(common);
  if(!images?.length)throw new Error('Model returned no image.');
  return {kind:'image',blob:await images[0].toBlob(),width:images[0].width??opts.width,height:images[0].height??opts.height};
}
