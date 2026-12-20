"""Check the PR description for uploaded photo references, without fetching user URLs."""
import json
import os
from pathlib import Path
import re
import subprocess

IMAGE = re.compile(
    r'(?:!\[[^\]\n]*\]\(\s*|<img\b[^>]*?\bsrc\s*=\s*["\x27])'
    r'(https://github\.com/user-attachments/assets/[0-9a-f]{8}-[0-9a-f]{4}-'
    r'[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?=[)"\x27\s])',re.I
)


def missing_photos(body, models):
    text=re.sub(r'<!--.*?-->|(?ms:^`{3}.*?^`{3})','',body,flags=re.S)
    used=set()
    missing=[]
    for model in models:
        section=re.search(r'^### +'+re.escape(model)+r'[ \t]*\r?\n(.*?)(?=^#{1,3} |\Z)',text,re.M|re.S)
        urls={url.lower() for url in IMAGE.findall(section[1])} if section else set()
        if not urls-used:
            missing.append(model)
        used.update(urls)
    return missing


def changed_models(base,head):
    diff=subprocess.check_output(['git','diff','--name-only','--no-renames','--diff-filter=AM',
                                  '-z',f'{base}...{head}','--','tvs/'])
    return [Path(name).stem for name in diff.decode().split('\0') if name.endswith('.json')]


if __name__=='__main__':
    pr=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text(encoding='utf8'))['pull_request']
    models=changed_models(pr['base']['sha'],pr['head']['sha'])
    missing=missing_photos(pr.get('body') or '',models)
    if missing:
        raise SystemExit('Add an installed-frame photo under a ### MODEL heading for each of: '
                         +', '.join(missing)+'. See contributors.MD.')
    print('Photo references found for',len(models),'TV records. Reviewer must inspect the photos.')
