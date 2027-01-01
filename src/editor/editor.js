import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {TransformControls} from "three/addons/controls/TransformControls.js";
export function createEditor({viewport,objectList,inspector,onChange,positionHud,onNotice=()=>{}}){
 const scene=new THREE.Scene();scene.background=new THREE.Color("#424d59");
 const camera=new THREE.PerspectiveCamera(50,1,.1,1000);camera.position.set(5,4,6);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;viewport.append(renderer.domElement);
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.target.set(0,.4,0);
 scene.add(new THREE.HemisphereLight(0xffffff,0x667080,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,8,5);scene.add(light);
 scene.add(new THREE.GridHelper(30,30,0x73808d,0x64717e));
 const objects=new Map();let selected=null,name="Untitled Project",inspectorTab="position";
 const gizmo=new TransformControls(camera,renderer.domElement);scene.add(gizmo.getHelper());gizmo.addEventListener("dragging-changed",e=>orbit.enabled=!e.value);gizmo.addEventListener("objectChange",()=>{hud();renderInspector();onChange(snapshot());});gizmo.addEventListener("mouseUp",()=>onChange(snapshot()));
 const ray=new THREE.Raycaster(),p=new THREE.Vector2();
 const resize=()=>{const w=Math.max(viewport.clientWidth,1),h=Math.max(viewport.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(viewport);resize();
 function snapshot(){return{format:"voxiom-project",version:1,name,objects:[...objects].map(([id,m])=>({id,name:m.name,type:"box",position:m.position.toArray(),rotation:m.rotation.toArray().slice(0,3),scale:m.scale.toArray(),color:"#"+m.material.color.getHexString()}))};}
 function hud(){const m=objects.get(selected);for(const a of ["x","y","z"])if(positionHud?.[a])positionHud[a].textContent=m?m.position[a].toFixed(2).replace(/\.00$/,""):"0";}
 function select(id){selected=id;const m=objects.get(id);if(m)gizmo.attach(m);else gizmo.detach();renderList();renderInspector();hud();}
 function addCube(d={}){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:d.color||"#bcbcbc",roughness:.65}));const id=d.id||crypto.randomUUID();m.name=d.name||"Cube "+(objects.size+1);m.position.fromArray(d.position||[0,.5,0]);if(d.rotation)m.rotation.set(...d.rotation);m.scale.fromArray(d.scale||[1,1,1]);m.userData.id=id;objects.set(id,m);scene.add(m);select(id);onChange(snapshot());}
 function renderList(){objectList.innerHTML="";for(const[id,m]of objects){const b=document.createElement("button");b.className="object-row"+(id===selected?" active":"");b.textContent="◇ "+m.name;b.onclick=()=>select(id);objectList.append(b);}}
 function renderInspector(){
  inspector.innerHTML="";
  const m=objects.get(selected);
  if(!m){inspector.innerHTML='<p class="muted">Pilih objek untuk mengedit.</p>';return;}
  const tabs=document.createElement("div");tabs.className="transform-tabs";
  for(const [key,label] of [["position","Posisi"],["rotation","Rotasi"],["scale","Skala"]]){
   const b=document.createElement("button");b.textContent=label;b.className=inspectorTab===key?"active":"";b.onclick=()=>{inspectorTab=key;renderInspector();};tabs.append(b);
  }
  inspector.append(tabs);
  const axisLabels=["X","Y","Z"];
  for(let i=0;i<3;i++){
   const row=document.createElement("label");row.className="property-field";
   const span=document.createElement("span");span.textContent=axisLabels[i];
   const input=document.createElement("input");input.type="number";input.step="0.1";input.inputMode="decimal";input.value=m[inspectorTab].toArray()[i].toFixed(2);
   const apply=()=>{const v=m[inspectorTab].toArray();v[i]=Number(input.value)||0;m[inspectorTab].fromArray(v);hud();onChange(snapshot());};
   input.addEventListener("change",apply);
   let dragX=0,dragValue=0,dragging=false;
   input.addEventListener("pointerdown",ev=>{if(ev.pointerType==="mouse"&&ev.button!==0)return;dragX=ev.clientX;dragValue=Number(input.value)||0;dragging=true;input.setPointerCapture(ev.pointerId);ev.preventDefault();});
   input.addEventListener("pointermove",ev=>{if(!dragging)return;const delta=ev.clientX-dragX;const next=dragValue+delta*0.02;input.value=next.toFixed(2);apply();});
   const stop=()=>{if(dragging){dragging=false;onChange(snapshot());}};
   input.addEventListener("pointerup",stop);input.addEventListener("pointercancel",stop);
   row.append(span,input);inspector.append(row);
  }
  const hint=document.createElement("p");hint.className="inspector-hint";hint.textContent="Geser angka ke kiri/kanan untuk mengubah nilai.";inspector.append(hint);
  const del=document.createElement("button");del.className="inspector-delete";del.textContent="Hapus objek";del.onclick=deleteSelected;inspector.append(del);
 }}