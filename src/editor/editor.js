import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {TransformControls} from "three/addons/controls/TransformControls.js";

export function createEditor({viewport,objectList,inspector,onChange=()=>{},positionHud,onNotice=()=>{}}){
 const scene=new THREE.Scene();
 scene.background=new THREE.Color("#424d59");
 const camera=new THREE.PerspectiveCamera(50,1,.1,1000);
 camera.position.set(5,4,6);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 viewport.append(renderer.domElement);
 const orbit=new OrbitControls(camera,renderer.domElement);
 orbit.enableDamping=true;orbit.target.set(0,.4,0);
 scene.add(new THREE.HemisphereLight(0xffffff,0x667080,2));
 const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,8,5);scene.add(light);
 const grid=new THREE.GridHelper(30,30,0x73808d,0x64717e);scene.add(grid);
 const objects=new Map();
 let selected=null,name="Untitled Project",inspectorTab="position",disposed=false;
 const gizmo=new TransformControls(camera,renderer.domElement);
 scene.add(gizmo.getHelper());
 gizmo.addEventListener("dragging-changed",e=>{orbit.enabled=!e.value;});
 gizmo.addEventListener("objectChange",()=>{hud();onChange(snapshot());});
 gizmo.addEventListener("mouseUp",()=>{hud();onChange(snapshot());});
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 const resize=()=>{if(disposed)return;const w=Math.max(viewport.clientWidth,1),h=Math.max(viewport.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewport);resize();
 function snapshot(){return{format:"voxiom-project",version:1,name,objects:[...objects].map(([id,m])=>({id,name:m.name,type:"box",position:m.position.toArray(),rotation:[m.rotation.x,m.rotation.y,m.rotation.z],scale:m.scale.toArray(),color:"#"+m.material.color.getHexString()}))};}
 function hud(){const m=objects.get(selected);for(const a of ["x","y","z"])if(positionHud?.[a])positionHud[a].textContent=m?m.position[a].toFixed(2).replace(/\.00$/,""):"0";}
 function renderList(){objectList.innerHTML="";for(const[id,m]of objects){const b=document.createElement("button");b.type="button";b.className="object-row"+(id===selected?" active":"");b.textContent="◇ "+m.name;b.addEventListener("click",()=>select(id));objectList.append(b);}}
 function renderInspector(){
  inspector.innerHTML="";
  const m=objects.get(selected);
  if(!m){inspector.innerHTML='<p class="muted">Pilih objek untuk mengedit.</p>';return;}
  const tabs=document.createElement("div");tabs.className="transform-tabs";
  for(const[key,label]of [["position","Posisi"],["rotation","Rotasi"],["scale","Skala"]]){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.className=inspectorTab===key?"active":"";
   b.addEventListener("click",()=>{inspectorTab=key;renderInspector();});tabs.append(b);
  }
  inspector.append(tabs);
  for(let i=0;i<3;i++){
   const row=document.createElement("label");row.className="property-field";
   const axis=document.createElement("span");axis.textContent=["X","Y","Z"][i];
   const input=document.createElement("input");input.type="number";input.step="0.1";input.inputMode="decimal";input.value=m[inspectorTab].toArray()[i].toFixed(2);
   const apply=()=>{const values=m[inspectorTab].toArray();const n=Number(input.value);if(!Number.isFinite(n))return;values[i]=inspectorTab==="scale"?Math.max(.01,n):n;m[inspectorTab].fromArray(values);hud();onChange(snapshot());};
   input.addEventListener("change",apply);
   let startX=0,startValue=0,dragging=false,moved=false;
   input.addEventListener("pointerdown",ev=>{if(ev.pointerType==="mouse"&&ev.button!==0)return;startX=ev.clientX;startValue=Number(input.value)||0;dragging=true;moved=false;try{input.setPointerCapture(ev.pointerId);}catch{}});
   input.addEventListener("pointermove",ev=>{if(!dragging)return;const delta=ev.clientX-startX;if(Math.abs(delta)>2)moved=true;if(!moved)return;const n=startValue+delta*.02;input.value=n.toFixed(2);apply();});
   const finish=()=>{if(!dragging)return;dragging=false;if(moved)onChange(snapshot());};
   input.addEventListener("pointerup",finish);input.addEventListener("pointercancel",finish);
   row.append(axis,input);inspector.append(row);
  }
  const hint=document.createElement("p");hint.className="inspector-hint";hint.textContent="Geser nilai ke kiri/kanan untuk mengubahnya.";inspector.append(hint);
  const del=document.createElement("button");del.type="button";del.className="inspector-delete";del.textContent="Hapus objek";del.addEventListener("click",deleteSelected);inspector.append(del);
 }
 function select(id){selected=id;const m=objects.get(id);if(m)gizmo.attach(m);else gizmo.detach();renderList();renderInspector();hud();}
 function addCube(data={}){
  const material=new THREE.MeshStandardMaterial({color:data.color||"#bcbcbc",roughness:.65});
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),material);
  const id=data.id||crypto.randomUUID();mesh.name=data.name||"Cube "+(objects.size+1);
  mesh.position.fromArray(Array.isArray(data.position)?data.position:[0,.5,0]);
  if(Array.isArray(data.rotation))mesh.rotation.set(...data.rotation);
  mesh.scale.fromArray(Array.isArray(data.scale)?data.scale:[1,1,1]);
  mesh.userData.id=id;objects.set(id,mesh);scene.add(mesh);select(id);onChange(snapshot());return id;
 }
 function deleteSelected(){const mesh=objects.get(selected);if(!mesh){onNotice("Pilih objek dulu.");return;}scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();objects.delete(selected);selected=null;gizmo.detach();renderList();renderInspector();hud();onChange(snapshot());}
 function setTransformMode(mode){if(!["translate","rotate","scale"].includes(mode))return;gizmo.setMode(mode);if(!objects.has(selected))onNotice("Pilih objek terlebih dahulu.");}
 function pointerDown(ev){
  if(ev.button!==0||ev.target!==renderer.domElement||gizmo.dragging)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.set(((ev.clientX-rect.left)/rect.width)*2-1,-((ev.clientY-rect.top)/rect.height)*2+1);
  ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects([...objects.values()],false);select(hits.length?hits[0].object.userData.id:null);
 }
 renderer.domElement.addEventListener("pointerdown",pointerDown);
 function resetCamera(){camera.position.set(5,4,6);orbit.target.set(0,.4,0);orbit.update();}
 function clear(){for(const mesh of objects.values()){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}objects.clear();selected=null;gizmo.detach();renderList();renderInspector();hud();}
 function newProject(){clear();name="Untitled Project";addCube();}
 function loadSnapshot(data){
  if(!data||data.format!=="voxiom-project"||!Array.isArray(data.objects))throw new Error("Format project tidak valid");
  clear();name=typeof data.name==="string"?data.name:"Imported Project";
  for(const item of data.objects){if(!item||item.type!=="box")continue;addCube(item);}
  if(!data.objects.length){renderList();renderInspector();hud();onChange(snapshot());}
 }
 function animate(){if(disposed)return;requestAnimationFrame(animate);orbit.update();renderer.render(scene,camera);}
 animate();
 return{newProject,addCube,deleteSelected,setTransformMode,resetCamera,getSnapshot:snapshot,loadSnapshot};
}