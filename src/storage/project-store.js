const DATABASE_NAME="voxiom-local";
const STORE_NAME="projects";
const CURRENT_PROJECT_KEY="current";
function openDatabase(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window)){reject(new Error("IndexedDB unavailable"));return;}
  const request=indexedDB.open(DATABASE_NAME,1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME);};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error("Database open failed"));
  request.onblocked=()=>reject(new Error("Database upgrade blocked"));
 });
}
export function createProjectStore(){
 let writeQueue=Promise.resolve();
 async function save(snapshot){
  const job=writeQueue.then(async()=>{
   const db=await openDatabase();
   try{await new Promise((resolve,reject)=>{const tx=db.transaction(STORE_NAME,"readwrite");tx.objectStore(STORE_NAME).put(snapshot,CURRENT_PROJECT_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Save aborted"));});}
   finally{db.close();}
  });
  writeQueue=job.catch(()=>{});
  return job;
 }
 async function load(){
  const db=await openDatabase();
  try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE_NAME,"readonly");const request=tx.objectStore(STORE_NAME).get(CURRENT_PROJECT_KEY);request.onsuccess=()=>resolve(request.result??null);request.onerror=()=>reject(request.error);tx.onabort=()=>reject(tx.error||new Error("Read aborted"));});}
  finally{db.close();}
 }
 return{save,load};
}