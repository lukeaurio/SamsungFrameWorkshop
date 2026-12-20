'use strict';
const $=id=>document.getElementById(id),T=THREE;
const db=JSON.parse($('catalog').textContent);
const live=location.protocol==='http:' && location.hostname==='127.0.0.1' && location.search==='?local';
let job;
let view=0,yaw=0,pitch=0,zoom=1,W,H,current,request=0;
const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,1,20000),stage=$('stage');
scene.add(root,new T.HemisphereLight(0xffffff,0xcbd7d0,1.75));
let lamp=new T.DirectionalLight(0xfff5dd,2);lamp.position.set(-3,5,6);scene.add(lamp);
let renderer;
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));stage.append(renderer.domElement)}catch(e){$('note').textContent='Enable WebGL for 3D. SCAD export still works.'}
function paint(){
 if(!renderer||!W)return;
 let w=stage.clientWidth,h=stage.clientHeight,r=w/h,v=(view>=3?Math.max(66,115/r)*.72:Math.max(H,W/r)*(view===2?.72:.62))/zoom;
 renderer.setSize(w,h);Object.assign(camera,{left:-v*r,right:v*r,top:v,bottom:-v});camera.position.z=9000;camera.updateProjectionMatrix();
 root.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera)
}
stage.onpointerdown=e=>stage.setPointerCapture(e.pointerId);
stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.008;pitch+=e.movementY*.008;paint()}};
stage.onwheel=e=>{e.preventDefault();zoom=Math.min(5,Math.max(.4,zoom*Math.exp(-e.deltaY*.001)));paint()};
// No frame geometry is constructed here. Every part comes from a binary STL.
function bytes(data){return Uint8Array.from(atob(data),x=>x.charCodeAt(0))}
function meshFor(name,color){
 if(job.style!=='Smooth'&&name.startsWith('Trim-')){
  const {vertices,faces}=job.get(name),geom=new T.BufferGeometry();
  const pos=new Float32Array(vertices.length*3),triangles=new Uint32Array(faces.length*3);
  for(let i=0;i<vertices.length;i++)pos.set(vertices[i],3*i);
  for(let i=0;i<faces.length;i++)triangles.set(faces[i],3*i);
  geom.setAttribute('position',new T.BufferAttribute(pos,3));
  geom.setIndex(new T.BufferAttribute(triangles,1));geom.computeVertexNormals();
  return new T.Mesh(geom,new T.MeshStandardMaterial({color,metalness:.13,roughness:.58,flatShading:true}))
 }
 const hash=current.parts[name];
 const data=new DataView(bytes(current.meshes?.[hash]||db.meshes[hash]).buffer);
 const n=data.getUint32(80,true),positions=new Float32Array(n*9);
 for(let f=0;f<n;f++)for(let j=0;j<9;j++)
  positions[9*f+j]=data.getFloat32(96+50*f+4*j,true);
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(positions,3));
 geom.computeVertexNormals();
 const obj=new T.Mesh(geom,new T.MeshStandardMaterial({color,metalness:.13,roughness:.58}));
 obj.add(new T.LineSegments(new T.EdgesGeometry(geom,32),new T.LineBasicMaterial({color:0x342410,transparent:true,opacity:.28})));
 return obj;
}
function draw(){
 if(!current)return;
 root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()});root.clear();
 const [w,h,,,width]=current.info,c=$('finish').value;
 W=w;H=h;
 const frame=new T.Group();
 root.add(frame);
 // Convert SCAD x-right, y-down, z-back to Three.js coordinates.
 frame.rotation.x=Math.PI;
 if(view===4){
  const [pw,z]=current.sample;
  const left=meshFor('Joint-B',c),right=meshFor('Joint-A',c),strap=meshFor('Strap','#d98e3b');
  left.geometry.computeBoundingBox();strap.geometry.computeBoundingBox();
  const size=left.geometry.boundingBox.getSize(new T.Vector3());
  const half=strap.geometry.boundingBox.getSize(new T.Vector3()).x/2;
  frame.position.set(-size.x,size.y/2,0);
  right.position.x=size.x;
  strap.rotation.y=Math.PI;strap.position.set(size.x+half,-12,z+22);
  frame.add(left,right,strap);
 }else if(view===3){
  const sample=meshFor('Coupon',c);
  sample.geometry.computeBoundingBox();
  const size=sample.geometry.boundingBox.getSize(new T.Vector3());
  frame.position.set(-size.x/2,size.y/2,0);frame.add(sample);
  if(current.parts['Trim-Coupon']){
   const trim=meshFor('Trim-Coupon',c);
   trim.rotation.y=Math.PI;trim.position.x=size.x;frame.add(trim)
  }
 }else{
  frame.position.set(-w/2,h/2,0);
  for(const [name,kind,side,i,origin,angle,offset,angles] of current.scene){
   const g=new T.Group();
   frame.add(g);g.position.fromArray(origin);g.rotation.z=T.MathUtils.degToRad(angle);
   const joint=kind==='strap'||kind==='elbow';
   const obj=meshFor(name,joint?'#d98e3b':c);
   obj.position.fromArray(offset);obj.rotation.set(...angles.map(x=>T.MathUtils.degToRad(x)));
   if(view===2){
    obj.position.y-=32;
    obj.position.z+=joint?30:kind==='trim'?-54:0;
    const span=side%2?h:w;
    obj.position.x+=(offset[0]/span-.5)*55;
   }
   g.add(obj)
  }
 }
 if(renderer)$('note').textContent=['Front · assembled','Rear · joining plates','Exploded · illustrative offsets','Section · magnet pocket','Joint · plate offset for inspection'][view];
 paint()
}
function choose(i){
 view=i;zoom=1;pitch=[0,0,.48,-.55,-.88][i];yaw=[0,Math.PI,Math.PI+.48,.74,Math.PI+.58][i];
 [...$('buttons').children].forEach((b,k)=>b.classList.toggle('active',k===i));draw()
}
;['Front','Rear','Exploded','Section','Joint'].forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>choose(i);$('buttons').append(b)
});
function show(model){
 try{job=PrintKit.project(model,db.meshes,$('texture').value)}
 catch(e){pending();$('error').textContent=e.message;return}
 current=model;
 $('surfaceNote').textContent=job.style==='Smooth'?'Smooth SCAD geometry. Finish color is preview only.':($('profile').value==='Modern'?'Adds a separate 1.6 mm facing. ':'')+'Physical relief in SCAD, STL and 3MF. Inspect Section to see the sample.';
 $('plateTitle').textContent=job.plates.length+' plates';
 $('sheet').replaceChildren(...job.plates.map((p,i)=>new Option((i+1)+' · '+p.label,i)));
 plateMap();
 const [w,h,x,y,width,usable,row]=model.info;
 $('metrics').innerHTML=[['Outside',w+' × '+h],['Opening',x+' × '+y],['Face width',width+' mm']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('');
 $('length').textContent=usable+' mm usable · '+row[1]+' × '+row[2]+' mm TV';
 const lines=model.plan.trim().split(/\r?\n/).slice(1).map(x=>x.split(','));
 const cuts=lines.filter(r=>r[3]==='yes'&&!r[0].startsWith('Trim')).map(r=>r[0]);
 const groups=new Map();
 for(const [name,qty,length,,use] of lines){
  if(use==='fit test')continue;
  const label=name.replace(/-\d+$/,'').replace('Trim-','Moulding · ');
  const key=label+'|'+length;
  groups.set(key,(groups.get(key)||0)+Number(qty))
 }
 $('plan').innerHTML='<table><tr><th>Part</th><th>Count</th><th>Length</th></tr>'+[...groups].map(([key,num])=>{
  const [label,length]=key.split('|');return '<tr><td>'+label+'</td><td>'+num+'</td><td>'+length+' mm</td></tr>'
 }).join('')+'</table><p><b>'+model.scene.length+' assembly pieces</b> · '+(cuts.length?'Sensor recess on '+cuts.join(', '):'No sensor recess')+'</p>';
 const count=model.magnets.trim().split('\n').length-1;
 const sizes=['mag_length','mag_height','mag_thickness'].map(k=>$(k).value).join(' × ');
 $('plan').insertAdjacentHTML('beforeend','<p><b>'+count+' magnet pockets</b> · '+sizes+' mm bars<br>Target positions need a physical fit check.</p>');
 $('error').textContent='';
 for(const k of ['save','csv','scad','locations','project','separate'])$(k).disabled=false;
 draw()
}
function download(name,raw){
 const link=document.createElement('a');link.download=name;
 const type=name.endsWith('.3mf')?'model/3mf':name.endsWith('.zip')?'application/zip':
            name.endsWith('.csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8';
 link.href=URL.createObjectURL(new Blob([raw],{type}));
 document.body.append(link);
 link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function plateMap(){
 const p=job.plates[+$('sheet').value],counts=new Map();
 const shapes=p.parts.map(a=>{
  counts.set(a.name,(counts.get(a.name)||0)+1);
  const fill=a.test?'#95a98b':a.name.startsWith('Trim')?'#c48d4e':['Strap','Elbow'].includes(a.name)?'#a3b8a3':'#235542';
  return '<rect rx="1" x="'+a.x+'" y="'+(job.height-a.y-a.h)+'" width="'+a.w+'" height="'+a.h+'" fill="'+fill+'"><title>'+a.name+'</title></rect>'
 });
 $('contents').innerText=[...counts].map(([n,q])=>q+' × '+n).join('\n');
 $('map').innerHTML='<svg viewBox="0 0 '+job.width+' '+job.height+'" style="background:#e5e8de;border-radius:8px">'+shapes.join('')+'</svg>'
}
$('sheet').onchange=plateMap;
function exportJob(mode){
 const base=['Frame',$('tv').selectedOptions[0].text.replace('″ ','-'),$('profile').value,job.style,$('plate').value].join('-');
 const ext=mode==='project'?'.3mf':mode==='separate'?'-plates.zip':'-STL.zip';
 const msg=$('progress');msg.hidden=false;msg.textContent='Preparing '+base+ext+' …';
 const code=$('engine').textContent+'\nself.onmessage=e=>{try{const {model,meshes,style,mode}=e.data,j=PrintKit.project(model,meshes,style);const out=mode==="project"?PrintKit.threeMF(j):PrintKit.archive(j,mode==="separate");self.postMessage(out,[out.buffer])}catch(err){self.postMessage({error:err.message})}}';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 const worker=new Worker(url);
 const controls=document.querySelectorAll('button,select,input');
 const before=Array.from(controls,b=>b.disabled);controls.forEach(b=>b.disabled=true);
 function done(error){
  worker.terminate();URL.revokeObjectURL(url);controls.forEach((b,i)=>b.disabled=before[i]);
  msg.hidden=!error;if(error)msg.textContent=error
 }
 worker.onmessage=e=>{if(!e.data.error)download(base+ext,e.data);done(e.data.error)};
 worker.onerror=e=>done(e.message||'Download failed. Try a desktop browser.');
 const meshes=Object.fromEntries(Object.values(current.parts).map(k=>[k,current.meshes?.[k]||db.meshes[k]]));
 worker.postMessage({model:current,meshes,mode,style:job.style})
}
for(const id of ['save','project','separate'])$(id).onclick=()=>exportJob(id);
$('scad').onclick=()=>download('Frame.scad',PrintKit.scad(current,job.style));
$('locations').onclick=()=>download('Magnets.csv',current.magnets);
$('csv').onclick=()=>download('Plan.csv',current.plan);
$('finish').onchange=draw;
const axes=['tv','profile','plate'];
const labels={tv:'Television',profile:'Picture frame',plate:'Bambu Lab plate'};
function controls(){
 $('fields').replaceChildren();$('options').replaceChildren();
 for(const key of [...axes,...Object.keys(db.fields).filter(k=>!axes.includes(k))]){
  const f=db.fields[key],axis=axes.includes(key);
  const el=document.createElement(axis?'select':'input');el.id=key;
  const label=document.createElement(axis?'div':'label');
  label.textContent=labels[key]||key.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
  el.setAttribute('aria-label',label.textContent);
  if(axis){
   const choices=Object.entries(f.options);
   if(key==='tv')choices.sort(([a],[b])=>a==='0'?1:b==='0'?-1:
    f.models[a].series.localeCompare(f.models[b].series)||f.models[a].diagonal_inches-f.models[b].diagonal_inches);
   for(const [k,v] of choices){
    if(k==='Veneer'||(k==='0'&&!live))continue;
    el.add(new Option(key==='tv'&&k!=='0'?v.replace('in ','″ '):key==='plate'&&k!=='0'?v+' · '+k+' mm':v,k))
   }
   el.onchange=select;
  }else{
   el.type='number';el.step='any';el.disabled=!live;el.oninput=pending;
  }
  el.value=f.default;label.append(el);$(axis?'options':'fields').append(label)
 }
 $('render').hidden=!live;
 $('hint').textContent=live?'Choose Custom for manual TV or plate values. Render to update the model.':'For custom measurements, run python serve.py from the project. This offline edition contains the compiled presets.';
 $('revision').textContent='SCAD · '+db.revision;
}
function settings(){
 const params=Object.fromEntries(Object.entries(db.fields).map(([k,f])=>[k,typeof f.default==='number'?Number($(k).value):$(k).value]));
 if(params.profile==='Modern'&&$('texture').value!=='Smooth')params.profile='Veneer';
 return params
}
function pending(){
 request++;
 for(const k of ['save','csv','scad','locations','project','separate'])$(k).disabled=true;
 $('error').textContent='Settings changed. Render to replace the previous preview.';
 $('status').textContent='Waiting for render';
}
function select(){
 const values=settings();
 const tv=db.fields.tv.models[values.tv];
 $('drawing').hidden=!tv;
 if(tv)$('drawing').href=tv.source;
 $('variant').textContent=tv?tv.series:'Custom';
 for(const key in db.fields){
  if(key.startsWith('custom_'))$(key).disabled=!live||(key==='custom_axis'?values.plate!==0:values.tv!==0)
 }
 const model=db.models[axes.map(k=>values[k]).join('/')];
 if(model && !live){
  show(model);$('status').textContent='Generated by OpenSCAD · offline';
 }else if(live)renderModel();
}
async function renderModel(){
 pending();const id=request;
 $('status').textContent='Rendering in OpenSCAD…';
 try{
  const response=await fetch('/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(settings())});
  const data=await response.json();
  if(id!==request)return;
  if(!response.ok)throw Error(data.error);
  show(data);$('revision').textContent='SCAD · '+data.revision;
  $('status').textContent='Local render complete'
 }catch(e){if(id===request){$('error').textContent=e.message;$('status').textContent='Render failed'}}
}
$('render').onclick=renderModel;
$('texture').onchange=select;
$('reset').onclick=()=>{$('texture').selectedIndex=0;controls();choose(0);select()};
new ResizeObserver(paint).observe(stage);
controls();choose(0);select();
// Keep the live editor synchronized with local SCAD saves.
if(live)setInterval(async()=>{
 try{
  const rev=await (await fetch('/revision')).json();
  if(rev!==db.revision)location.reload()
 }catch{ $('status').textContent='Local editor disconnected' }
},2200);
