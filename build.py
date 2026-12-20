"""Offline OpenSCAD -> STL -> Three.js compiler. Python 3.10+, standard library."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import base64, csv, hashlib, io, itertools, json, os, re, struct, subprocess, tempfile, zipfile
ROOT=Path(__file__).resolve().parent
from televisions import model_source, metadata
ENGINE=os.getenv('OPENSCAD','openscad')
AXES=('tv','profile','plate')
PARAM=re.compile(r'^([a-z_]+) = ([^;]+);(?: // \[([^\]]+)\])?',re.M)
def schema(source):
    fields={}
    for name,value,opts in PARAM.findall(source.split('\nmode =')[0]):
        default=json.loads(value)
        options={}
        for item in opts.split(',') if opts else []:
            key,_,label=item.partition(':')
            options[key]=label or key
        fields[name]=dict(default=default,options=options)
    fields["tv"]["models"]=metadata(source)
    return fields

def configure(source,values):
    fields=schema(source)
    for name,value in values.items():
        field=fields[name]
        if field['options'] and str(value) not in field['options']:
            raise ValueError('Unknown option for '+name)
        if isinstance(field['default'],(float,int)) and (type(value) not in (int,float) or not 0<=value<=5000):
            raise ValueError('Invalid '+name)
    def replace(match):
        name=match[1]
        if name not in values:return match[0]
        return match[0].replace(' = '+match[2]+';', ' = '+json.dumps(values[name])+';',1)
    return PARAM.sub(replace,source)

def encode(raw):
    return base64.b64encode(raw).decode()

def run(folder,out,*args):
    proc=subprocess.run([ENGINE,*args,'-o',out,'Frame.scad'],cwd=folder,capture_output=True,text=True,timeout=120)
    path=folder/out
    log=proc.stderr+(path.read_text(encoding='utf8') if path.exists() and out.endswith('.echo') else '')
    if proc.returncode or 'ERROR:' in log or not path.exists():
        raise ValueError(next((line for line in log.splitlines() if 'ERROR:' in line),log[-600:]))
    return path

def part_name(k,s,i):
    if k in ('segment','trim'):
        return ('Trim-' if k=='trim' else '')+['Top','Right','Bottom','Left'][s]+f'-{i:02}'
    return k.title().replace('_','-')

TEXTURES=('Smooth','Stipple','Gesso','Wood')

def compile_model(source,values,texture="Smooth"):
    if texture not in TEXTURES:
        raise ValueError('Unknown texture')

    code=configure(source,values)
    code,count=re.subn(r'^texture = "[^"]+";',f'texture = "{texture}";',code,flags=re.M)
    if count!=1:
        raise ValueError('Missing texture setting in OpenSCAD template')
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        (folder/'Frame.scad').write_text(code,encoding='utf8')
        lines=run(folder,'layout.echo').read_text(encoding='utf8').splitlines()
        records=[json.loads(line[6:]) for line in lines if line.startswith('ECHO: [')]
        info=next(r[1:] for r in records if r[0]=='info')
        placements=[r[1:] for r in records if r[0]=='place']
        surface=next(r[1:] for r in records if r[0]=="surface")
        sample=next(r[1:] for r in records if r[0]=='sample')
        for record in placements:
            for idx in (3,5):
                record[idx]=[whole+fraction/100000 for whole,fraction in record[idx]]
        if not placements or len(placements)>600:raise ValueError('Check assembly size')
        copies=Counter(part_name(*p[:3]) for p in placements)
        jobs={'Coupon':('coupon',0,1),'Joint-A':('joint_a',0,1),'Joint-B':('joint_b',0,1)}
        signatures={tuple(r[1:4]):json.dumps([r[1],r[4:]]) for r in records if r[0]=='shape'}
        cache={}
        magnets=io.StringIO()
        table=csv.writer(magnets)
        table.writerow(['Part','Center from outer corner mm','Center from piece start mm'])
        for r in records:
            if r[0]=='mag':table.writerow([part_name('segment',r[1],r[2]),r[3],r[4]])
        if info[-1]:jobs['Trim-Coupon']=('trim_coupon',0,1)
        for p in placements:jobs[part_name(*p[:3])]=p[:3]
        names={}; meshes={}; rows=io.StringIO()
        writer=csv.writer(rows)
        writer.writerow(['Part','Copies','Length mm','Sensor relief','Use'])
        bundle=io.BytesIO()
        with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('Frame.scad',code)
            if info[6][0]:
                z.writestr('TV.json', json.dumps(metadata(code)[str(info[6][0])],indent=2))
            z.writestr('Magnets.csv',magnets.getvalue())
            for path in ('PRINTING.md','LICENSE','LICENSING.md','LICENSES/CC-BY-NC-SA-4.0.txt'):
                z.write(ROOT/path,path)
            for name,(kind,s,i) in jobs.items():
                shape=signatures.get((kind,s,i),name)
                if shape not in cache:
                    cache[shape]=run(folder,name+'.stl','--export-format','binstl','-D','mode='+json.dumps(kind),'-D',f'side={s}','-D',f'piece={i}').read_bytes()
                raw=cache[shape]
                n=struct.unpack_from('<I',raw,80)[0]
                if not n or len(raw)!=84+50*n: raise ValueError('Bad mesh '+name)
                vertices=[v[3:12] for v in struct.iter_unpack('<12fH',raw[84:])]
                bounds=[(min(axis),max(axis)) for axis in (list(itertools.chain.from_iterable(v[j::3] for v in vertices)) for j in range(3))]
                sizes=[hi-lo for lo,hi in bounds]
                if abs(bounds[2][0])>.002 or max(sizes[:2])>info[5]+.002:raise ValueError('Print envelope exceeded by '+name)
                digest=hashlib.sha256(raw).hexdigest()[:24]
                names[name]=digest
                meshes[digest]=encode(raw)
                z.writestr(name+'.stl',raw)
                cut=any(p[-1] and part_name(*p[:3])==name for p in placements)
                writer.writerow([name,copies.get(name,1),round(sizes[0],4),'yes' if cut else '', 'assembly' if name in copies else 'fit test'])
            z.writestr('Plan.csv',rows.getvalue())
        scene=[[part_name(*p[:3]),*p] for p in placements]
        return dict(surface=surface,sample=sample,magnets=magnets.getvalue(),info=info,scene=scene,parts=names,meshes=meshes,plan=rows.getvalue(),zip=encode(bundle.getvalue()),code=code)

def build():
    source=model_source()
    fields=schema(source)
    matrix=list(itertools.product(*[[type(fields[k]['default'])(x) for x in fields[k]['options'] if x!='0'] for k in AXES]))
    data=dict(fields=fields,models={},meshes={},revision=hashlib.sha256(source.encode()).hexdigest()[:12])
    def one(options):
        result=compile_model(source,dict(zip(AXES,options)))
        print('Rendered',*options,flush=True)
        return result
    with ThreadPoolExecutor(max_workers=int(os.getenv('JOBS',4))) as pool:
        for options,result in zip(matrix,pool.map(one,matrix)):
            data['meshes'].update(result.pop('meshes'))
            data['models']['/'.join(map(str,options))]=result
    dest=ROOT/'dist'
    dest.mkdir(exist_ok=True)
    (dest/'Frame.scad').write_text(source,encoding='utf8')
    (dest/'catalog.json').write_text(json.dumps(data,separators=(',',':')))
    publish()

def publish():
    dest=ROOT/'dist'
    data=(dest/'catalog.json').read_text(encoding='utf8')
    if json.loads(data)['revision']!=hashlib.sha256(model_source().encode()).hexdigest()[:12]:
        raise ValueError('Model changed. Run python build.py')
    page=template(data)
    (dest/'index.tmp').write_text(page,encoding='utf8')
    (dest/'index.tmp').replace(dest/'index.html')

def template(data):
    page=(ROOT/'web/template.html').read_text(encoding='utf8')
    for token,file in [('THREE_JS','vendor/three.min.js'),('LICENSE_TEXT','vendor/LICENSE'),('FFLATE_LICENSE','vendor/fflate.LICENSE'),('FFLATE_JS','vendor/fflate.js'),('EXPORT_JS','web/print.js'),('APP_JS','web/app.js')]:
        page=page.replace(token,(ROOT/file).read_text(encoding='utf8'))
    page=page.replace('CATALOG_JSON',data.replace('<',r'\u003c'))
    return page


def print_kit(tv,profile,plate,texture,out):
    """Build a single native kit directly from source, independent of dist/catalog.json."""
    records=metadata(model_source())
    if str(tv) not in records:
        raise ValueError('Unknown catalog ID. Choose from '+', '.join(records))
    record=records[str(tv)]
    base=f"{record['series']}-{record['diagonal_inches']}-{profile}-{texture}-{plate}"
    values=dict(tv=tv,profile=profile,plate=plate)
    print('OpenSCAD rendering',base,flush=True)
    model=compile_model(model_source(),values,texture)
    model['nativeTexture']=texture
    out=Path(out)
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        folder=Path(tmp).resolve()
        payload=folder/'input.json'
        payload.write_text(json.dumps(model,separators=(',',':')),encoding='utf8')
        subprocess.run([os.getenv('NODE','node'),str(ROOT/'print-kit.cjs'),str(payload),str(folder),base],check=True)
        (folder/(base+'.scad')).write_text(model['code'],encoding='utf8')
        for path in folder.glob(base+'*'):
            path.replace(out/path.name)
    print('Wrote',out.resolve())

if __name__=='__main__':
    import argparse
    from televisions import DEFAULT
    parser=argparse.ArgumentParser(description='Build Frame Workshop or render one OpenSCAD print kit.')
    scope=parser.add_mutually_exclusive_group()
    scope.add_argument('--web-only',action='store_true',help='Reuse a previously built catalog')
    scope.add_argument('--kit',action='store_true',help='Render just the chosen print project')
    scope.add_argument('--site-only',action='store_true',help='Build the preset site without the native print kit')
    parser.add_argument('--tv',type=int,default=DEFAULT,help='Numeric TV catalog ID')
    parser.add_argument('--profile',choices=['Classical','Modern'],default='Classical')
    parser.add_argument('--plate',type=int,choices=[180,256,320],default=256)
    parser.add_argument('--texture',choices=TEXTURES,default='Gesso')
    parser.add_argument('--out',type=Path,default=ROOT/'dist'/'print')
    args=parser.parse_args()
    if args.web_only:
        publish()
    else:
        if not args.kit:
            build()
        if not args.site_only:
            print_kit(args.tv,args.profile,args.plate,args.texture,args.out)
