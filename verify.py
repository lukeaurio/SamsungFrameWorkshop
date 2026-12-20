"""Regression checks for generated site, preview and downloadable print kits."""
import base64, csv, hashlib, io, json, zipfile, itertools, struct
from collections import Counter
from televisions import model_source, registry, DIMENSIONS
from build import ROOT, AXES, schema, configure

def check():
    source=model_source()
    data=json.loads((ROOT/'dist/catalog.json').read_text(encoding='utf8'))
    html=(ROOT/'dist/index.html').read_text(encoding='utf8')
    embedded=html.split('id="catalog">',1)[1].split('</script>',1)[0]
    assert json.loads(embedded)==data
    assert data['revision']==hashlib.sha256(source.encode()).hexdigest()[:12]
    fields=schema(source)
    choices=[[x for x in fields[k]['options'] if x!='0'] for k in AXES]
    assert set(data['models'])=={'/'.join(x) for x in itertools.product(*choices)}
    records=registry()
    files=0
    for key,m in data['models'].items():
        selected={k:type(fields[k]['default'])(v) for k,v in zip(AXES,key.split('/'))}
        assert m['code']==configure(source,selected)
        expected=Counter(row[0] for row in m['scene'])
        with zipfile.ZipFile(io.BytesIO(base64.b64decode(m['zip']))) as z:
            assert z.testzip() is None
            for path in ('LICENSE','LICENSING.md','LICENSES/CC-BY-NC-SA-4.0.txt'):
                assert z.read(path)==(ROOT/path).read_bytes()
            tv=records[selected['tv']]
            assert json.loads(z.read('TV.json'))==tv
            assert m['info'][6][0]==tv['id']
            assert all(abs(v-tv[k])<0.01 for k,v in zip(DIMENSIONS,m['info'][6][1:],strict=True))
            assert z.read('Magnets.csv').decode()==m['magnets']
            assert z.read('PRINTING.md')==(ROOT/'PRINTING.md').read_bytes()
            seats=list(csv.reader(io.StringIO(m['magnets'])))[1:]
            assert [r[0] for r in seats]==[r[0] for r in m['scene'] if r[1]=='segment']
            assert {'Joint-A','Joint-B','Coupon'}<=m['parts'].keys()
            for side in range(4):
                rails=[p[6][0] for p in m['scene'] if p[1]=='segment' and p[2]==side]
                trims=[p[6][0] for p in m['scene'] if p[1]=='trim' and p[2]==side]
                if m['info'][-1]:
                    assert len(trims)==len(rails)+1
                    assert all(abs(a-b)>1 for a in rails for b in trims)
                else:assert not trims
            assert z.read('Frame.scad').decode()==m['code']
            assert z.read('Plan.csv').decode()==m['plan']
            plan=list(csv.DictReader(io.StringIO(m['plan'])))
            assert {row['Part']:int(row['Copies']) for row in plan if row['Use']=='assembly'}==expected
            assert set(m['parts'])=={row['Part'] for row in plan}
            for name,ref in m['parts'].items():
                raw=z.read(name+'.stl')
                assert raw==base64.b64decode(data['meshes'][ref])
                assert hashlib.sha256(raw).hexdigest()[:24]==ref
                edges=Counter()
                for t in struct.iter_unpack('<12fH',raw[84:]):
                    a,b,c=t[3:6],t[6:9],t[9:12]
                    for i,j in ((a,b),(b,c),(c,a)):
                        edges[tuple(sorted((i,j)))]+=1
                assert edges and set(edges.values())=={2},(key,name)
                files+=1
    print('Verified',len(data['models']),'kits and',files,'STLs, revision',data['revision'])

if __name__=='__main__':check()
