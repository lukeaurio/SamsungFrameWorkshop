// The CLI passes actual OpenSCAD STL files. Only layout and packaging run in Node.
const fs=require('node:fs'),path=require('node:path'),kit=require('./web/print.js');
const [input,folder,base]=process.argv.slice(2);
const model=JSON.parse(fs.readFileSync(input,'utf8'));
const job=kit.project(model,{},model.nativeTexture);
const write=(suffix,data)=>fs.writeFileSync(path.join(folder,base+suffix),data);
write('.3mf',kit.threeMF(job));
write('-STL.zip',kit.archive(job));
write('-Plates.zip',kit.archive(job,true));
console.log('Packed',job.plates.length,'plates for',base);
