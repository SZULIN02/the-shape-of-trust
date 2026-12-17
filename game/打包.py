"""Run after node 构建.cjs. Creates the source and standalone web archives."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
from hashlib import sha256

root = Path(__file__).resolve().parent
prefix = '信任的形状-V3.2-七章回归版'
notices = ['THIRD-PARTY-NOTICES.txt', 'Apache-2.0.txt', 'Nicky-Case-CC0.txt',
           'css/kuai-OFL.txt', '素材与许可.md', '素材校验清单.json']
web = {p: root/p for p in notices}
web['index.html'] = root/'离线即玩.html'
web['学习算法复核.md'] = root/'学习算法复核.md'
web['版本说明.md'] = root/'版本说明.md'
source = {}
for folder in ['js','css','assets','tests']:
    for p in (root/folder).rglob('*'):
        if p.is_file() and p.suffix in {'.js','.cjs','.csv','.wav','.mp3','.png','.json','.css','.txt','.ttf'}:
            source[p.relative_to(root).as_posix()] = p
for name in notices + ['学习算法复核.md','试玩说明.md','index.html','words.html','favicon.png','离线即玩.html','版本说明.md','学习者复测.md','构建.cjs','合成音效.cjs','打包.py']:
    source[name] = root/name
for kind, items in [('源码与测试',source),('GitHub-Pages',web)]:
    out = root.parent/(prefix+'-'+kind+'.zip')
    tmp = out.with_suffix('.zip.part')
    with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=7) as z:
        for name,p in sorted(items.items()):
            z.write(p,name)
    with ZipFile(tmp) as z:
        assert not z.testzip()
        assert set(z.namelist()) == set(items)
        for name, p in items.items():
            assert z.read(name) == p.read_bytes()
    tmp.replace(out)
    print(kind,len(items),out.stat().st_size,sha256(out.read_bytes()).hexdigest())
