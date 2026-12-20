// Run after build.py. No Node package installation needed.
const assert=require('node:assert/strict'),kit=require('../web/print.js');
const db=require('../dist/catalog.json'),zip=require('../vendor/fflate.js');
let total=0;
function closed({vertices,faces}){
 const edges=new Map(),n=vertices.length;
 for(const [a,b,c] of faces){
  assert(a!==b&&a!==c&&b!==c);
  for(const [x,y] of [[a,b],[b,c],[c,a]]){
   if(!edges.delete(y*n+x)){assert(!edges.has(x*n+y));edges.set(x*n+y,true)}
  }
 }
 assert.equal(edges.size,0)
}
for(const [key,m] of Object.entries(db.models)){
 const job=kit.project(m,db.meshes,m.info.at(-1)?'Gesso':'Smooth');
 const prod=job.plates.filter(s=>!s.test).flatMap(s=>s.parts.map(p=>p.name));
 assert.deepEqual(prod.sort(),m.scene.map(p=>p[0]).sort());
 assert(job.plates[0].test);
 assert(job.plates[0].parts.some(p=>p.name==='Strap'));
 for(const sheet of job.plates){
  sheet.parts.forEach((p,i)=>{
   assert(p.x>=0&&p.y>=0&&p.x+p.w<=job.width+.001&&p.y+p.h<=job.height+.001);
   if(job.plate===256)assert(p.x>=21||p.y>=32);
   for(const q of sheet.parts.slice(0,i))assert(q.x+q.w+3.999<=p.x||p.x+p.w+3.999<=q.x||q.y+q.h+3.999<=p.y||p.y+p.h+3.999<=q.y);
   if(p.name.startsWith('Trim-')){
    const mesh=job.get(p.name),{lo,size}=kit.bounds(mesh);
    assert(Math.abs(p.w-size[0])<.002&&Math.abs(p.h-size[1])<.002&&lo[2]===0);
    closed(mesh)
   }
  })
 }
 total+=job.plates.length
}
for(const style of ['Stipple','Gesso','Wood','Smooth']){
 const job=kit.project(db.models['50/Classical/256'],db.meshes,style);
 const parts=zip.unzipSync(kit.threeMF(job,[job.plates[0]]));
 assert(parts['3D/3dmodel.model']);
 assert(zip.strFromU8(parts['Metadata/model_settings.config']).includes('Fit tests 1'));
 closed(job.get('Trim-Coupon'))
}
console.log('Checked',total,'plates across',Object.keys(db.models).length,'base layouts and four sample finishes.')
