import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MODELS,WAN_LORA,validateOptions} from '../src/config.js';
import {loadPipeline,generateMedia} from '../src/media.js';
const input={prompt:'A tiny floating island',model:'wan',size:'416x256',steps:'4',seed:'42',frames:'17',speed:'fast'};
test('video presets use 4n+1 frames at 16 fps and fast guidance',()=>{
  const v=validateOptions(input);
  assert.equal(v.num_frames,17);assert.equal(v.fps,16);assert.equal(v.guidance_scale,1);assert.equal(v.width,416);
});
test('standard Wan uses guidance 5, supports 81 frames and 50 steps',()=>{
  const v=validateOptions({...input,size:'832x480',frames:'81',steps:'50',speed:'standard'});
  assert.equal(v.guidance_scale,5);assert.equal(v.num_frames,81);
});
test('invalid settings and image/video sizes are rejected',()=>{
  for(const patch of [{frames:'16'},{frames:'1000'},{size:'1024x1024'},{speed:'unknown'},{steps:'51'}]) assert.throws(()=>validateOptions({...input,...patch}));
  assert.throws(()=>validateOptions({...input,model:'bonsai'}));
});
test('Wan loader checks compatibility, loads LoRA and enables offload',async()=>{
  const calls=[],pipe={load_lora_weights:async x=>calls.push(['lora',x]),enable_model_cpu_offload:()=>calls.push(['offload'])};
  const engine={WanPipeline:{checkAvailability:async r=>{calls.push(['check',r]);return {ok:true}},from_pretrained:async(r,o)=>{calls.push(['load',r,o.device_map]);return pipe}}};
  assert.equal(await loadPipeline(engine,'wan',{speed:'fast'}),pipe);
  assert.deepEqual(calls,[['check',MODELS.wan.repo],['load',MODELS.wan.repo,'cpu'],['lora',WAN_LORA],['offload']]);
});
test('base Wan skips LoRA, and image loader keeps existing API',async()=>{
  const calls=[],pipe={load_lora_weights:async()=>calls.push('lora'),enable_model_cpu_offload:()=>calls.push('offload')};
  const loader={checkAvailability:async()=>({ok:true}),from_pretrained:async()=>pipe};
  await loadPipeline({WanPipeline:loader},'wan',{memory:false,speed:'standard'});
  await loadPipeline({DiffusionPipeline:loader},'bonsai',{memory:false});
  assert.deepEqual(calls,[]);
});
test('failed accelerated adapter load disposes incomplete pipeline',async()=>{
  let disposed=false;
  const pipe={load_lora_weights:async()=>{throw new Error('download failed')},dispose:async()=>{disposed=true}};
  await assert.rejects(loadPipeline({WanPipeline:{checkAvailability:async()=>({ok:true}),from_pretrained:async()=>pipe}},'wan',{speed:'fast'}),/download failed/);
  assert.equal(disposed,true);
});
test('incompatible device stops before weight download',async()=>{
  await assert.rejects(loadPipeline({WanPipeline:{checkAvailability:async()=>({ok:false,reason:'GPU unavailable'}),from_pretrained:()=>assert.fail('must not download')}},'wan'),/GPU unavailable/);
});
class Generator{manual_seed(seed){return {seed}}}
test('video pipeline receives frame count and returns MP4 with actual metadata',async()=>{
  const opts=validateOptions(input),seq=Array.from({length:17},()=>({width:416,height:256}));
  const blob=new Blob(['mock-encoded-video'],{type:'video/mp4'});
  let encoded=false;
  const output=await generateMedia({Generator,export_to_video:async (f,path,fps)=>{assert.equal(f,seq);assert.equal(path,undefined);assert.equal(fps,16);return blob}},
    async o=>{assert.equal(o.num_frames,17);assert.equal(o.guidance_scale,1);assert.equal(o.generator.seed,42);return {frames:[seq]}},
    opts,()=>{},()=>{encoded=true});
  assert.equal(encoded,true);assert.equal(output.kind,'video');assert.equal(output.blob,blob);assert.equal(output.duration,17/16);
});
test('image pipeline still returns PNG and receives no video arguments',async()=>{
  const opts=validateOptions({prompt:'dragon',model:'bonsai',size:'512x512',steps:4,seed:42});
  const blob=new Blob(['mock image'],{type:'image/png'});
  const output=await generateMedia({Generator},async o=>{assert.equal(o.num_frames,undefined);return {images:[{toBlob:async()=>blob}]}},opts,()=>{});
  assert.equal(output.kind,'image');assert.equal(output.blob,blob);
});
test('empty video fails rather than returning a fake result',async()=>{
  await assert.rejects(generateMedia({Generator},async()=>({frames:[]}),validateOptions(input),()=>{}),/no video frames/);
});
