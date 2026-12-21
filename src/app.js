import './style.css';
import {MODELS,SIZES,validateOptions} from './config.js';
import {saveImage,listImages,deleteImage} from './storage.js';
const $=id=>document.getElementById(id);
const t={
 en:{title:'Create images',sub:'Run image generation on your own GPU.',model:'MODEL',prompt:'PROMPT',size:'RESOLUTION',steps:'STEPS',seed:'SEED (OPTIONAL)',prepare:'Prepare model',generate:'Generate image',offline:'Offline network lock',memory:'Low-memory mode',gallery:'Your creations',empty:'Your generated images will appear here.',clear:'Release GPU',download:'Download PNG',examples:'Try a prompt',device:'Device',ready:'Ready to set up',license:'Model license',tip:'First use downloads several GB. Choose a model, prepare it, generate one image, then test with the network lock.',lockHelp:'Blocks external network requests intercepted by the studio. Missing cached files cause an error.',history:'History',status:'Status'},
 fa:{title:'ساخت تصویر',sub:'تولید تصویر با پردازنده گرافیکی دستگاه خودت',model:'مدل',prompt:'پرامپت',size:'رزولوشن',steps:'تعداد مراحل',seed:'عدد Seed (اختیاری)',prepare:'آماده‌سازی مدل',generate:'تولید تصویر',offline:'قفل اتصال اینترنت',memory:'حالت حافظه کم',gallery:'تصاویر ساخته‌شده',empty:'تصاویر تولیدشده اینجا نمایش داده می‌شوند.',clear:'آزادسازی حافظه GPU',download:'دانلود PNG',examples:'پرامپت پیشنهادی',device:'دستگاه',ready:'آماده راه‌اندازی',license:'مجوز مدل',tip:'اجرای اول چند گیگابایت دانلود دارد. مدل را آماده و یک تصویر تولید کنید؛ سپس قفل اینترنت را امتحان کنید.',lockHelp:'درخواست‌های خارجی که از سرویس‌ورکر عبور کنند مسدود می‌شوند. فایل ذخیره‌نشده باعث خطا می‌شود.',history:'تاریخچه',status:'وضعیت'}
};
let lang=localStorage.getItem('studio-language')==='fa'?'fa':'en', pipe=null, currentModel=null, busy=false, engine=null, currentURL=null, galleryURLs=[];
const examples=['A magical floating island with a small cottage and a waterfall, dreamy fantasy art.','A cute little astronaut robot holding a yellow flower, 3D cartoon style, purple background.','A peaceful lake with a giant glowing moon, watercolor painting.'];
$('app').innerHTML=`<header><div class="brand"><span class="mark">L</span><div>Local AI Studio<small>Browser image generation</small></div></div><div class="head-right"><span id="gpu" class="chip">Checking WebGPU</span><button id="language" class="quiet">فارسی / EN</button></div></header>
<main><section class="intro"><div><h1 data-i="title"></h1><p data-i="sub"></p></div><a href="https://github.com/huggingface/diffusers.js" target="_blank" rel="noopener">Diffusers.js ↗</a></section>
<div class="workspace"><aside class="panel controls"><label data-i="model" for="model"></label><select id="model">${Object.entries(MODELS).map(([k,m])=>`<option value="${k}">${m.name} — ${m.size}</option>`).join('')}</select><p id="license" class="muted"></p><label for="prompt" data-i="prompt"></label><textarea id="prompt" rows="5" placeholder="A magical floating island…"></textarea><button id="example" class="textbutton" data-i="examples"></button>
<div class="row"><div><label for="size" data-i="size"></label><select id="size">${SIZES.map(([w,h])=>`<option value="${w}x${h}" ${w===512&&h===512?'selected':''}>${w} × ${h}</option>`).join('')}</select></div><div><label for="steps" data-i="steps"></label><input id="steps" type="number" min="1" max="12" value="4"></div></div>
<label for="seed" data-i="seed"></label><input id="seed" type="number" min="0" max="4294967295" placeholder="Random">
<label class="toggle"><input type="checkbox" id="memory" checked><span data-i="memory"></span></label>
<button id="prepare" class="secondary" data-i="prepare"></button><button id="generate" class="primary" data-i="generate"></button><button id="release" class="textbutton" data-i="clear"></button>
<div class="separator"></div><label class="toggle"><input type="checkbox" id="offline" disabled><span data-i="offline"></span></label><p class="muted" data-i="lockHelp"></p><p class="muted" data-i="tip"></p></aside>
<section class="panel canvas-panel"><div class="canvas"><div id="empty"><span class="empty-icon">✧</span><p data-i="empty"></p></div><img id="output" alt="Generated image" hidden></div><div class="result-bar"><div><small data-i="status"></small><p id="status" aria-live="polite"></p></div><a id="download" class="secondary" hidden data-i="download"></a></div><progress id="progress" hidden max="100"></progress><div id="details" class="muted"></div></section></div>
<section class="gallery"><h2 data-i="history"></h2><div id="gallery" class="grid"></div></section></main>`;
function translate(){document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t[lang][el.dataset.i]);modelInfo();}
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error)}
function progress(value){$('progress').hidden=false;if(Number.isFinite(value))$('progress').value=Math.max(0,Math.min(100,value));else $('progress').removeAttribute('value');}
function setBusy(v){busy=v;['model','memory','prepare','generate','release','size','steps','seed','prompt','example','offline'].forEach(id=>$(id).disabled=v|| (id==='offline'&&!navigator.serviceWorker?.controller));if(!v)$('progress').hidden=true;}
function modelInfo(){const m=MODELS[$('model').value];$('license').textContent=`${t[lang].license}: ${m.license}`;}
async function swMessage(type,value){return new Promise((resolve,reject)=>{const controller=navigator.serviceWorker?.controller;if(!controller)return reject(new Error('Offline worker is not controlling this page. Refresh and try again.'));const ch=new MessageChannel();const timer=setTimeout(()=>reject(new Error('Offline worker did not respond.')),5000);ch.port1.onmessage=({data})=>{clearTimeout(timer);data?.ok?resolve(data):reject(new Error(data?.error||'Offline worker error'));};controller.postMessage({type,value},[ch.port2]);});}
async function initSW(){if(!('serviceWorker'in navigator))return;try{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller){await new Promise(resolve=>{const timer=setTimeout(resolve,3000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve();},{once:true});});}if(navigator.serviceWorker.controller){$('offline').checked=(await swMessage('GET_OFFLINE')).offline;$('offline').disabled=busy;}}catch(e){console.warn('Offline worker:',e);}}
async function initGPU(){try{const adapter=await navigator.gpu?.requestAdapter();$('gpu').textContent=adapter?'WebGPU available':'WebGPU unavailable';$('gpu').classList.toggle('ok',!!adapter);if(!adapter)status('WebGPU is unavailable. Use a supported Chrome or Edge browser.',true);}catch(e){$('gpu').textContent='WebGPU unavailable';status(String(e),true);}}
async function release(){const old=pipe;pipe=null;currentModel=null;if(old)await old.dispose();}
async function prepare(){
  const key=$('model').value, mem=$('memory').checked, identity=key+':'+mem;
  if(pipe&&currentModel===identity)return;
  await release();
  if(!navigator.gpu)throw new Error('WebGPU is not supported in this browser.');
  await navigator.storage?.persist?.().catch(()=>false);
  status('Checking model compatibility…');progress();
  engine ||= await import('@huggingface/diffusers');
  const {DiffusionPipeline}=engine;
  const result=await DiffusionPipeline.checkAvailability(MODELS[key].repo);
  if(!result.ok)throw new Error(result.reason||'Model cannot run on this device.');
  status('Loading model files…');
  try {
    pipe=await DiffusionPipeline.from_pretrained(MODELS[key].repo,{
      ...(mem?{device_map:'cpu'}:{}),
      progress_callback:({component,loaded,total,phase,fromCache})=>{
        const pct=total&&Number.isFinite(loaded)?100*loaded/total:NaN;
        status(`${fromCache?'Cached':'Loading'} ${component||''} · ${Number.isFinite(pct)?Math.round(pct)+'%':phase||''}`);
        progress(pct);
      }
    });
    if(mem)pipe.enable_model_cpu_offload();
    currentModel=identity;status('Model ready.');
  }catch(e){await release().catch(()=>{});throw e;}
}
async function work(fn){if(busy)return;setBusy(true);try{await fn()}catch(e){status(e?.message||String(e),true)}finally{setBusy(false);}}
function show(record){if(currentURL)URL.revokeObjectURL(currentURL);currentURL=URL.createObjectURL(record.blob);$('output').src=currentURL;$('output').hidden=false;$('empty').hidden=true;$('download').href=currentURL;$('download').download='local-ai-'+record.id+'.png';$('download').hidden=false;$('details').textContent=`${record.model} · ${record.width} × ${record.height} · ${record.steps} steps · seed ${record.seed} · ${record.seconds.toFixed(1)} s`;}
async function renderGallery(){galleryURLs.forEach(URL.revokeObjectURL);galleryURLs=[];$('gallery').replaceChildren();for(const record of await listImages()){const url=URL.createObjectURL(record.blob);galleryURLs.push(url);const card=document.createElement('article');card.className='card';const img=document.createElement('img');img.src=url;img.alt=record.prompt;img.loading='lazy';img.onclick=()=>show(record);const caption=document.createElement('p');caption.textContent=record.prompt;const btn=document.createElement('button');btn.className='textbutton';btn.textContent=lang==='fa'?'حذف':'Delete';btn.onclick=async()=>{if(confirm(lang==='fa'?'تصویر حذف شود؟':'Delete this image?')){await deleteImage(record.id);await renderGallery();}};card.append(img,caption,btn);$('gallery').append(card);}}
$('model').onchange=modelInfo;
$('language').onclick=()=>{lang=lang==='fa'?'en':'fa';localStorage.setItem('studio-language',lang);translate();renderGallery().catch(console.warn)};
$('example').onclick=()=>{$('prompt').value=examples[Math.floor(Math.random()*examples.length)]};
$('prepare').onclick=()=>work(prepare);
$('release').onclick=()=>work(async()=>{await release();status('GPU memory released.')});
$('offline').onchange=async()=>{try{await swMessage('SET_OFFLINE',$('offline').checked);status($('offline').checked?'Offline network lock enabled.':'Online downloads enabled.');}catch(e){$('offline').checked=!$('offline').checked;status(e.message,true);}};
$('generate').onclick=()=>work(async()=>{
  const opts=validateOptions(Object.fromEntries(['prompt','model','size','steps','seed'].map(k=>[k,$(k).value])));
  await prepare();const start=performance.now();status('Generating image…');progress();
  const {images}=await pipe({
    prompt:opts.prompt,width:opts.width,height:opts.height,num_inference_steps:opts.num_inference_steps,
    generator:new engine.Generator().manual_seed(opts.seed),
    progress_callback:(stage,step,total)=>{status(stage==='denoise'?`Denoising · ${step} / ${total}`:`Generating · ${stage}`);progress(stage==='denoise'&&total?100*step/total:NaN);}
  });
  const blob=await images[0].toBlob();
  const record={id:crypto.randomUUID(),created:Date.now(),prompt:opts.prompt,model:MODELS[opts.model].name,width:opts.width,height:opts.height,steps:opts.num_inference_steps,seed:opts.seed,seconds:(performance.now()-start)/1000,blob};
  show(record);try{await saveImage(record);await renderGallery();status('Image complete.')}catch(e){status('Image complete; gallery save failed: '+e.message,true);}
});
translate();status(t[lang].ready);initGPU();initSW();renderGallery().catch(console.warn);
