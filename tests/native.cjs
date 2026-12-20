// Cross-engine regression. Invoke after python build.py. Compare oriented
// triangles in print coordinates, independent of the order in the STL file.
const kit=require('../web/print.js');
const db=require('../dist/catalog.json');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const cp=require('node:child_process'),assert=require('node:assert/strict');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'frame-native-'));
const engine=process.env.OPENSCAD||'openscad';
function canonical(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const tris=new Map();
 for(let i=0;i<d.getUint32(80,true);i++){
  const a=[0,1,2].map(j=>[0,4,8].map(k=>d.getFloat32(96+50*i+12*j+k,true)).join(','));
  const first=a.indexOf([...a].sort()[0]);
  const key=a.slice(first).concat(a.slice(0,first)).join('/');
  tris.set(key,1+(tris.get(key)||0));
 }
 return tris
}
function check(profile,style,part,side=0,piece=1){
 const model=db.models['50/'+profile+'/256'];
 const job=kit.project(model,db.meshes,style);
 const mode=part==='Trim-Coupon'?'trim_coupon':'trim';
 const scad=kit.scad(model,style);
 assert(scad.includes('texture = "'+style+'";'));
 fs.writeFileSync(path.join(tmp,'Frame.scad'),scad);
 cp.execFileSync(engine,['--export-format','binstl','-o','part.stl','-D','mode="'+mode+'"','-D','side='+side,'-D','piece='+piece,'Frame.scad'],{cwd:tmp,stdio:'pipe'});
 const native=canonical(fs.readFileSync(path.join(tmp,'part.stl')));
 const preview=canonical(kit.binary(job.get(part)));
 assert.equal(native.size,preview.size,part+' triangle count');
 let unmatched=0;
 for(const [tri,count] of native)if(preview.get(tri)!==count)unmatched++;
 console.log(profile,style,part,native.size,'triangles,',unmatched,'different');
 assert.equal(unmatched,0,'OpenSCAD and browser relief disagree');
}
try{
 for(const profile of ['Classical','Veneer']){
  for(const style of ['Gesso','Wood','Stipple'])check(profile,style,'Trim-Coupon');
 }
 check('Classical','Gesso','Trim-Bottom-02',2,2);
 check('Classical','Wood','Trim-Right-01',1,1);
 check('Veneer','Stipple','Trim-Top-02',0,2);
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
