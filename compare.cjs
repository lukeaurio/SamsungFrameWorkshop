// Optional single-plate sampler for the default 50-inch classical profile.
const fs=require('node:fs'),kit=require('./web/print.js'),db=require('./dist/catalog.json');
const m=db.models['50/Classical/256'];
const finishes=['Smooth','Stipple','Gesso','Wood'];
const sheets=[{label:'Classical finish comparison',parts:finishes.map((name,i)=>({name,copy:1,x:103,y:18+i*58}))}];
const job={width:256,height:256,plate:256,style:'Samples',plates:sheets,
 get:style=>kit.project(m,db.meshes,style).get('Trim-Coupon')};
fs.writeFileSync('dist/P1S-Texture-Samples.3mf',kit.threeMF(job));
