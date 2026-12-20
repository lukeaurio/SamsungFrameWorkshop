"""TV registry. All public dimensions are millimetres except diagonal_inches."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DEFAULT = 50
DIMENSIONS = ('width_mm', 'height_mm', 'depth_mm', 'sensor_right_mm', 'sensor_width_mm')
KEYS = {'id', 'series', 'diagonal_inches', 'source', *DIMENSIONS}


def unique_keys(items):
    result = {}
    for k, v in items:
        if k in result:
            raise ValueError(f'duplicate key {k}')
        result[k] = v
    return result


def validate(tv):
    if not isinstance(tv, dict) or set(tv) != KEYS:
        raise ValueError(f'required fields: {sorted(KEYS)}')
    if type(tv['id']) is not int or not 1 <= tv['id'] <= 5000:
        raise ValueError('id must be a stable integer in 1..5000')
    if not isinstance(tv['series'], str) or not re.fullmatch('[A-Z0-9][A-Z0-9_-]{1,39}',tv['series']):
        raise ValueError('invalid series')
    if type(tv['diagonal_inches']) is not int or not 1 <= tv['diagonal_inches'] <= 200:
        raise ValueError('invalid diagonal_inches')
    for field in DIMENSIONS:
        n = tv[field]
        if type(n) not in (int, float) or not 0 <= n <= 5000:
            raise ValueError(f'invalid {field}')
    w,h,d,right,width = (tv[k] for k in DIMENSIONS)
    if not w > h > d > 14:
        raise ValueError('expected landscape width > body height > depth > 14 mm')
    if width == 0 and right != 0:
        raise ValueError('set both sensor fields to zero to disable relief')
    if width and min(right,w-right-width) <= 14:
        raise ValueError('sensor conflicts with a corner or exceeds the body')
    link=tv['source']
    if not isinstance(link,str) or not link.startswith('https://') or not urlsplit(link).hostname or any(c.isspace() for c in link):
        raise ValueError('supply an HTTPS source URL')


def registry(directory=ROOT/'tvs'):
    records={}
    for file in sorted(directory.glob('*.json')):
        try:
            tv=json.loads(file.read_text(encoding='utf8'),object_pairs_hook=unique_keys)
            validate(tv)
            if file.stem != f"{tv['series']}-{tv['diagonal_inches']}":
                raise ValueError('filename must be SERIES-INCHES.json')
            if tv['id'] in records:
                raise ValueError(f"duplicate id {tv['id']}")
            records[tv['id']]=tv
        except ValueError as error:
            raise ValueError(f'{file.name}: {error}') from error
    if DEFAULT not in records:
        raise ValueError('default TV missing')
    return records


def model_source(directory=ROOT/'tvs'):
    records=registry(directory)
    source=(ROOT/'model/Frame.scad').read_text(encoding='utf8')
    opts=','.join(f"{i}:{r['diagonal_inches']}in {r['series']}" for i,r in records.items())
    rows=[[i,*(r[k] for k in DIMENSIONS)] for i,r in records.items()]
    # Metadata is encoded in the standalone CAD file so changes also invalidate the cache.
    metadata=json.dumps(records,ensure_ascii=True,separators=(',',':'))
    block=f'// TV_SPECS {metadata}\ntv = {DEFAULT}; // [{opts},0:Custom]'
    source=source.replace('tv = 0; // TV_OPTIONS',block)
    source=source.replace('models=[]; // TV_ROWS','models='+json.dumps(rows)+';')
    for field,key in zip(('body_w','body_h','body_d','sensor_right','sensor_width'),DIMENSIONS):
        source=re.sub(rf'^custom_{field} = .*?;',f'custom_{field} = {records[DEFAULT][key]};',source,flags=re.M)
    if '// TV_SPECS ' not in source or 'models=[[' not in source:
        raise ValueError('Missing TV template markers')
    return source


def metadata(source):
    return json.loads(next(line.removeprefix('// TV_SPECS ') for line in source.splitlines()
                           if line.startswith('// TV_SPECS ')))


if __name__=='__main__':
    out=ROOT/'dist/Frame.scad'
    out.parent.mkdir(exist_ok=True)
    out.write_text(model_source(),encoding='utf8')
    print(f'Validated {len(registry())} TVs and generated {out}')
