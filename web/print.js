// Frame Workshop print exports. Shared by the offline viewer and Node regression tests.
const PrintKit=(()=>{
const zip=typeof require==='function'?require('../vendor/fflate.js'):fflate;
const utf=zip.strToU8;
function decode(s){
 if(typeof Buffer!=='undefined' && typeof Buffer.from==='function')return Buffer.from(s,'base64');
 const raw=atob(s),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes
}
function readSTL(data){
 const d=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const vertices=[],faces=[],lookup=new Map();
 for(let i=0;i<d.getUint32(80,true);i++){
  const f=[];
  for(let j=0;j<3;j++){
   const p=[0,4,8].map(o=>d.getFloat32(96+50*i+12*j+o,true)),key=p.join(',');
   if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(p)}
   f.push(lookup.get(key))
  }
  faces.push(f)
 }
 return {vertices,faces}
}
function binary({vertices,faces}){
 const buf=new Uint8Array(84+50*faces.length),d=new DataView(buf.buffer);
 d.setUint32(80,faces.length,true);
 faces.forEach((ids,i)=>{
  const [a,b,c]=ids.map(j=>vertices[j]),u=b.map((v,j)=>v-a[j]),v=c.map((x,j)=>x-a[j]);
  const n=[0,1,2].map(j=>u[(j+1)%3]*v[(j+2)%3]-u[(j+2)%3]*v[(j+1)%3]);
  const len=Math.hypot(...n);
  if(!(len>0))throw Error('Degenerate relief triangle');
  let p=84+50*i;
  for(const point of [n.map(x=>x/len),a,b,c])for(const x of point){d.setFloat32(p,x,true);p+=4}
 });
 return buf
}
function noise(x,y){
 const hash=(i,j)=>{
  let h=Math.imul(i,374761393)+Math.imul(j,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296
 };
 const i=Math.floor(x),j=Math.floor(y),smooth=t=>t*t*(3-2*t),u=smooth(x-i),v=smooth(y-j);
 return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1))
}
function relief(style,x,y){
 if(style==='Stipple')return .20*noise(x/1.15,y/1.15);
 if(style==='Gesso')return .16*noise(x/3.8,y/3.8)+.14*noise(x/1.35,y/1.35);
 if(style==='Wood')return .105*(1+Math.sin(2.5*y+5*noise(x/34,y/12)+.5*Math.sin(x/20)))+.035*noise(x/3,y);
 throw Error('Unknown finish')
}
// Sweep the SCAD-provided profile on a shared rail coordinate system.
// X is reversed in print orientation. All relief is outward (+Z), leaving Z=0 flat.
function textured(model,name,style){
 const [contour,ledge,,limits,sensor]=model.surface,B=model.info[4];
 const item=model.scene.find(p=>p[0]===name);
 const side=item?item[2]:0,index=item?item[3]:0;
 const run=model.scene.filter(p=>p[1]==='trim'&&p[2]===side);
 const end=item?item[6][0]:50,start=index>1?run[index-2][6][0]:0,L=end-start;
 const first=index===1,last=index===run.length&&!!item;
 const [A,C]=limits.map(([i,j])=>i+j/1e5);
 const cut=!!item&&side===2&&sensor>0&&end>A&&start<C;
 const left=cut?Math.max(0,end-C):0,right=cut?Math.min(L,end-A):0;
 const step=style==='Stipple'?1.0:1.35;
 const profile=contour.map(([y,z])=>[y*B/44,z]);
 // Give vertical steps a microscopic draft to keep the end walls single valued.
 for(let i=1;i<profile.length;i++)if(profile[i][0]<=profile[i-1][0])profile[i][0]=profile[i-1][0]+.012;
 const rows=[profile[0]];
 for(let i=1;i<profile.length;i++){
  const [y,z]=profile[i-1],[Y,Z]=profile[i],n=Math.ceil((Y-y)/.82);
  for(let k=1;k<=n;k++){
   const next=k===n?Y:y+(Y-y)*k/n;
   if(cut&&rows.at(-1)[0]<ledge-1e-6&&next>ledge+1e-6)rows.push([ledge,z+(Z-z)*(ledge-y)/(Y-y)]);
   rows.push([Math.abs(next-ledge)<1e-6?ledge:next,z+(Z-z)*k/n])
  }
 }
 const knots=[0,...(cut?[left,right].filter(x=>x>1e-5&&x<L-1e-5):[]),L];
 const vertices=[],faces=[];
 // Each sensor-aligned strip shares its edge vertices with the next strip.
 const grid=rows.map(()=>[]);
 let col=0;
 const regions=[];
 for(let r=1;r<knots.length;r++){
  const a=knots[r-1],b=knots[r],n=Math.ceil((b-a)/step),mid=(a+b)/2;
  const notch=cut&&mid>left&&mid<right;
  const height=notch?rows.findIndex(p=>p[0]===ledge):rows.length-1;
  if(height<1)throw Error('Invalid sensor cut');
  regions.push([col,col+n,height]);
  for(let j=0;j<=height;j++){
   const [y,z]=rows[j],lo=a===0&&last?y:a,hi=b===L&&first?L-y:b;
   if(hi<=lo)throw Error('Trim collides with sensor');
   for(let k=0;k<=n;k++){
    if(grid[j][col+k]!==undefined)continue;
    const x=lo+(hi-lo)*k/n;
    const u=end-x;
    const fade=Math.max(0,Math.min(1,y,B-y,first?u-y:1,last?x-y:1,
     cut?Math.hypot(Math.max(left-x,0,x-right),Math.max(0,ledge-y)):1));
    grid[j][col+k]=vertices.length;
    vertices.push([x,y,z+fade*relief(style,u,y)],[x,y,0]);
   }
  }
  col+=n
 }
 // Boundary edges are wound counterclockwise as seen from above.
 function wall(a,b){faces.push([a,b+1,b],[a,a+1,b+1])}
 for(let r=0;r<regions.length;r++){
  const [a,b,h]=regions[r];
  for(let i=a;i<b;i++){
   wall(grid[0][i],grid[0][i+1]);wall(grid[h][i+1],grid[h][i]);
   for(let j=0;j<h;j++){
    const p=grid[j][i],q=grid[j][i+1],s=grid[j+1][i],t=grid[j+1][i+1];
    faces.push([p,q,t],[p,t,s],[p+1,t+1,q+1],[p+1,s+1,t+1])
   }
  }
  for(let j=regions[r-1]?.[2]||0;j<h;j++)wall(grid[j+1][a],grid[j][a]);
  for(let j=regions[r+1]?.[2]||0;j<h;j++)wall(grid[j][b],grid[j+1][b])
 }
 return {vertices,faces}
}
function bounds(mesh){
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
 for(const v of mesh.vertices)for(let j=0;j<3;j++){
  lo[j]=Math.min(lo[j],v[j]);hi[j]=Math.max(hi[j],v[j])
 }
 return {lo,hi,size:hi.map((x,i)=>x-lo[i])}
}
function project(model,store,style){
 if(model.nativeTexture && style!==model.nativeTexture)throw Error('Selected finish differs from rendered STL');
 const get=name=>!model.nativeTexture&&style!=='Smooth'&&name.startsWith('Trim-')?
   textured(model,name,style):readSTL(decode(model.meshes?.[model.parts[name]]||store[model.parts[name]]));
 const value=key=>Number(model.code.split('\n'+key+' = ')[1].split(';')[0]);
 const plate=value('plate'),width=plate===320?325:plate||value('custom_axis'),height=plate||width;
 const margin=value('margin'),gap=4;
 const parts=model.plan.trim().split(/\r?\n/).slice(1).flatMap(line=>{
  const [name,count,,,use]=line.split(',');
  const {size}=bounds(readSTL(decode(model.meshes?.[model.parts[name]]||store[model.parts[name]])));
  return Array.from({length:+count},(_,i)=>({name,copy:i+1,w:size[0],h:size[1],test:use==='fit test'}))
 });
 parts.push({...parts.find(p=>p.name==='Strap')||{name:'Strap',w:36,h:model.sample[0]},copy:0,test:true});
 const plates=[];
 function fits(placed,p,x,y){
  if(x+p.w>width-margin+.001||y+p.h>height-margin+.001)return false;
  if(plate===256&&x<21&&y<32)return false;
  return placed.every(q=>q.x+q.w+gap<=x+.0001||x+p.w+gap<=q.x+.0001||q.y+q.h+gap<=y+.0001||y+p.h+gap<=q.y+.0001)
 }
 for(const p of parts.sort((a,b)=>Number(b.test)-Number(a.test)||b.w-a.w||b.h-a.h)){
  let found=false;
  for(let j=0;j<=plates.length&&!found;j++){
   const existing=plates[j];
   if(existing&&existing.test!==p.test)continue;
   const sheet=existing||{test:p.test,parts:[]},placed=sheet.parts;
   const coords=(k,s,extra)=>[...new Set([margin,...(plate===256?[Math.max(margin,extra)]:[]),...placed.map(q=>q[k]+q[s]+gap)])].sort((a,b)=>a-b);
   loop:for(const y of coords('y','h',32))for(const x of coords('x','w',21)){
    if(!fits(placed,p,x,y))continue;
    placed.push({...p,x,y});if(!existing)plates.push(sheet);
    found=true;break loop
   }
   if(!existing&&!found)throw Error('No safe plate position for '+p.name)
  }
 }
 if(plates.length>36)throw Error('Too many plates. Increase usable bed size.');
 let tests=0,production=0;
 for(const sheet of plates)sheet.label=sheet.test?'Fit tests '+(++tests):'Frame '+(++production);
 return {get,style,plates,width,height,plate,model}
}
function pack(write){
 const chunks=[];let size=0;
 const out=new zip.Zip((e,d)=>{if(e)throw e;chunks.push(d);size+=d.length});
 const file=(name,data,level=3)=>{
  const stream=level?new zip.ZipDeflate(name,{level}):new zip.ZipPassThrough(name);out.add(stream);
  const push=d=>stream.push(typeof d==='string'?utf(d):d,false);
  if(typeof data==='function')data(push);else push(data);
  stream.push(new Uint8Array(),true)
 };
 write(file);out.end();
 const bytes=new Uint8Array(size);let n=0;
 for(const chunk of chunks){bytes.set(chunk,n);n+=chunk.length}
 // Store final CRCs and lengths in the local headers for readers without
 // support for streamed data descriptors. All names are ASCII, no ZIP64.
 const d=new DataView(bytes.buffer),read=i=>d.getUint32(i,true),short=i=>d.getUint16(i,true);
 const eocd=size-22,central=read(eocd+16);
 let pos=central,dest=0;
 for(let i=0;i<short(eocd+10);i++){
  const from=read(pos+42);
  const length=30+short(from+26)+short(from+28)+read(pos+20);
  if(read(from)!==0x04034b50||read(pos)!==0x02014b50)throw Error('Invalid ZIP header');
  bytes.copyWithin(from+10,pos+12,pos+28);
  bytes[from+6]&=247;bytes[pos+8]&=247;
  d.setUint32(pos+42,dest,true);
  bytes.copyWithin(dest,from,from+length);dest+=length;
  pos+=46+short(pos+28)+short(pos+30)+short(pos+32)
 }
 d.setUint32(eocd+16,dest,true);bytes.copyWithin(dest,central);
 return bytes.subarray(0,dest+size-central)
}
const xml='<?xml version="1.0" encoding="UTF-8"?>\n';
function threeMF(job,plates=job.plates){
 const {width,height,plate}=job;
 const cols=Math.ceil(Math.sqrt(plates.length));
 const printer={180:'A1 mini',256:'P1S',320:'H2D'}[plate];
 const config={printable_area:['0x0',width+'x0',width+'x'+height,'0x'+height],filament_colour:['#BF9559'],nozzle_diameter:['0.4']};
 if(printer){
   config.printer_model='Bambu Lab '+printer;
   config.printer_settings_id=config.printer_model+' 0.4 nozzle'
 }
 const fmt=x=>String(+x.toFixed(7));
 const items=[],objects=[],members=[];
 return pack(file=>{
  file('[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/></Types>');
  file('_rels/.rels',xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rel0" Target="/3D/3dmodel.model" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>');
  file('3D/3dmodel.model',push=>{
   push(xml+'<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021"><metadata name="Application">BambuStudio-02.00.00.00</metadata><metadata name="Designer">Frame Workshop</metadata><metadata name="LicenseTerms">Frame Workshop design artwork, CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">Frame Workshop '+job.style+'</metadata><resources>');
   plates.forEach((sheet,k)=>{
    const inst=[];
    for(const p of sheet.parts){
     const id=items.length+1,n=p.name+'-'+(p.test?'test':p.copy);
     const mesh=job.get(p.name),{lo,size}=bounds(mesh);
     const center=lo.map((a,i)=>a+size[i]/2);
     const translation=[(k%cols)*1.2*width+p.x+size[0]/2,-Math.floor(k/cols)*1.2*height+p.y+size[1]/2,size[2]/2];
     push('<object id="'+id+'" type="model" name="'+n+'"><mesh><vertices>');
     let buffer='';
     for(const [x,y,z] of mesh.vertices){
      buffer+='<vertex x="'+fmt(x-center[0])+'" y="'+fmt(y-center[1])+'" z="'+fmt(z-center[2])+'"/>';
      if(buffer.length>131072){push(buffer);buffer=''}
     }
     push(buffer+'</vertices><triangles>');buffer='';
     for(const [a,b,c] of mesh.faces){
      buffer+='<triangle v1="'+a+'" v2="'+b+'" v3="'+c+'"/>';
      if(buffer.length>131072){push(buffer);buffer=''}
     }
     push(buffer+'</triangles></mesh></object>');
     items.push('<item objectid="'+id+'" transform="1 0 0 0 1 0 0 0 1 '+translation.map(fmt).join(' ')+'"/>');
     objects.push('<object id="'+id+'"><metadata key="name" value="'+n+'"/><metadata key="extruder" value="1"/><part id="1" subtype="normal_part"><metadata key="name" value="'+n+'"/><metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/></part></object>');
     inst.push('<model_instance><metadata key="object_id" value="'+id+'"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="'+id+'"/></model_instance>')
    }
    members.push('<plate><metadata key="plater_id" value="'+(k+1)+'"/><metadata key="plater_name" value="'+sheet.label+'"/><metadata key="locked" value="false"/>'+inst.join('')+'</plate>')
   });
   push('</resources><build>'+items.join('')+'</build></model>')
  });
  file('Metadata/model_settings.config',xml+'<config>'+objects.join('')+members.join('')+'</config>');
  file('Metadata/project_settings.config',JSON.stringify(config))
 })
}
function scad(model,style){
 return model.code.replace(/^texture = "[^"]+";/m,'texture = "' + style + '";')
}
function archive(job,separate=false){
 return pack(file=>{
  if(separate){
   job.plates.forEach((p,i)=>file(String(i+1).padStart(2,'0')+'-'+p.label.replaceAll(' ','-')+'.3mf',threeMF(job,[p]),0))
  }
  for(const [name,data] of Object.entries(zip.unzipSync(decode(job.model.zip)))){
   if(name.endsWith('.stl')&&separate)continue;
   if(name==='Frame.scad'){file(name,scad(job.model,job.style));continue}
   if(!job.model.nativeTexture&&job.style!=='Smooth'&&name.startsWith('Trim-')&&name.endsWith('.stl'))file(name,binary(job.get(name.slice(0,-4))));
   else file(name,data)
  }
  file('Plates.csv','Plate,Group,Part,Copy,X mm,Y mm\n'+job.plates.flatMap((s,k)=>s.parts.map(p=>[k+1,s.label,p.name,p.copy,p.x.toFixed(3),p.y.toFixed(3)].join(','))).join('\n'));
  file('Surface.txt',job.style+'\nFrame.scad contains the selected finish. Use mode trim_coupon to inspect it.\nFirst plate is for tests and includes one extra Strap.\n')
 })
}
return {scad,project,threeMF,archive,bounds,binary}
})();
if(typeof module!=='undefined')module.exports=PrintKit;
