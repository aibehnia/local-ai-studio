let dbPromise;
function db(){
  return dbPromise ||= new Promise((resolve,reject)=>{
    const req=indexedDB.open('local-ai-studio-gallery',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('images',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
async function run(mode,fn){
  const tx=(await db()).transaction('images',mode);
  return new Promise((resolve,reject)=>{
    const req=fn(tx.objectStore('images'));
    tx.oncomplete=()=>resolve(req.result);
    tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Storage transaction aborted'));
  });
}
export const saveImage=(record)=>run('readwrite',s=>s.put(record));
export const listImages=async()=> (await run('readonly',s=>s.getAll())).sort((a,b)=>b.created-a.created);
export const deleteImage=(id)=>run('readwrite',s=>s.delete(id));
