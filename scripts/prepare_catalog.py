#!/usr/bin/env python3
"""Generate a static catalog and copy guides without rewriting their bytes."""
import json
from xml.etree import ElementTree as ET
import re
import shutil
import subprocess
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
ICONS = {'book-open', 'database', 'cloud', 'code', 'terminal', 'graduation-cap', 'languages', 'flask-conical', 'layers', 'shield', 'network', 'leaf', 'clipboard-list', 'file-text', 'calculator', 'brain', 'server', 'globe', 'refresh-cw', 'cpu'}

class Head(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.title = []
        self.in_title = False
        self.done = False
    def handle_starttag(self, tag, attrs):
        if self.done: return
        if tag == 'body': self.done = True; return
        if tag == 'title': self.in_title = True
        if tag == 'meta':
            attrs = dict(attrs)
            name = (attrs.get('name') or '').strip().lower()
            if name and name not in self.meta:
                self.meta[name] = (attrs.get('content') or '').strip()
    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False
        if tag == 'head': self.done = True
    def handle_data(self, data):
        if self.in_title and not self.done: self.title.append(data)

def clean(value):
    return ' '.join(value.split())

def git_date(root, file):
    try:
        result = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', file.relative_to(root).as_posix()], cwd=root, capture_output=True, text=True, timeout=5)
        return result.stdout.strip() or None
    except (OSError, subprocess.TimeoutExpired):
        return None

def overrides(file):
    sidecar = file.with_suffix(file.suffix + '.card.json')
    if not sidecar.exists(): return {}
    data = json.loads(sidecar.read_text(encoding='utf-8'))
    if not isinstance(data, dict): raise ValueError(f'{sidecar}: expected object')
    return {k:v for k,v in data.items() if k in {'title','description','icon','color','version','updated','svg'} and isinstance(v,str)}


def validate_svg(svg):
    if len(svg.encode('utf-8')) > 65536 or re.search(r'<!|<\?', svg):
        raise ValueError('SVG inválido: máximo 64 KiB, sin DTD ni declaraciones XML')
    root = ET.fromstring(svg)
    allowed = {'svg','g','path','circle','ellipse','rect','line','polyline','polygon','title','desc'}
    attrs = {'viewBox','width','height','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','d','points','transform','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','fill-rule','clip-rule','opacity','fill-opacity','stroke-opacity','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','preserveAspectRatio'}
    ns = '{http://www.w3.org/2000/svg}'
    if root.tag not in ('svg', ns+'svg'): raise ValueError('Se requiere un SVG')
    for el in root.iter():
        if el.tag.removeprefix(ns) not in allowed: raise ValueError('Elemento SVG no admitido: '+el.tag)
        for key,value in el.attrib.items():
            if key not in attrs or re.search(r'url\s*\(|javascript:|data:',value,re.I): raise ValueError('Atributo SVG no admitido: '+key)
    return svg

def parse_guide(file, source, root, warn=print):
    relative = file.relative_to(source)
    parser = Head()
    try:
        parser.feed(file.read_text(encoding='utf-8-sig'))
        parser.close()
    except (UnicodeError, OSError) as exc:
        raise ValueError(f'{relative}: se requiere HTML legible en UTF-8: {exc}') from exc
    meta = parser.meta.copy()
    for key, value in overrides(file).items():
        meta[key if key == "description" else "quiztats:" + key] = value
    def get(name, default=''):
        return clean(meta.get(name, '')) or default
    if get('quiztats:catalog').lower() in {'false', '0', 'no'}: return None
    fallback = clean(re.sub(r'[-_]+', ' ', file.stem)).title() or file.name
    title = get('quiztats:title', clean(''.join(parser.title)) or fallback)
    color = get('quiztats:color', '#64748b')
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', color):
        warn(f'{relative}: color inválido; se usa #64748b')
        color = '#64748b'
    icon = get('quiztats:icon', 'book-open')
    icon_path = None
    if icon not in ICONS:
        p = PurePosixPath(icon)
        if not p.is_absolute() and '\\' not in icon and not any(x in icon for x in ('?', '#', ':')) and p.suffix.lower() == '.svg':
            candidate = (file.parent / icon).resolve()
            if candidate.is_relative_to(source.resolve()) and candidate.is_file() and not any(part.startswith('.') for part in candidate.relative_to(source.resolve()).parts):
                icon_path = 'guides/' + candidate.relative_to(source.resolve()).as_posix()
        if not icon_path: warn(f'{relative}: icono desconocido o ruta SVG inválida; se usa book-open')
        icon = 'book-open'
    updated = get('quiztats:updated')
    if updated:
        try:
            if date.fromisoformat(updated).isoformat() != updated: raise ValueError()
        except ValueError:
            warn(f'{relative}: fecha inválida; se utiliza Git si está disponible')
            updated = ''
    svg = overrides(file).get('svg', '')
    if svg:
        svg = validate_svg(svg)
        icon_path = None
    return dict(id=relative.as_posix(), path='guides/'+relative.as_posix(), title=title,
                description=get('description'), iconSvg=svg or None,
                icon=icon, iconPath=icon_path, color=color.lower(), version=get('quiztats:version'),
                updated=updated or git_date(root, file))

def prepare(root=ROOT, warn=print):
    source = root / 'guides'
    source.mkdir(exist_ok=True)
    if source.is_symlink(): raise ValueError('guides/ no puede ser un enlace simbólico')
    entries = sorted(source.rglob('*'))
    for item in entries:
        if item.is_symlink(): raise ValueError(f'No se admiten enlaces simbólicos: {item.relative_to(source)}')
    guides = []
    for file in entries:
        rel = file.relative_to(source)
        if file.is_file() and file.suffix.lower() == '.html' and not any(part.startswith(('.', '_')) for part in rel.parts):
            guide = parse_guide(file, source, root, warn)
            if guide: guides.append(guide)
    guides.sort(key=lambda g: (g['title'].casefold(), g['id']))
    output = root / 'public' / 'guides'
    if output.exists(): shutil.rmtree(output)
    shutil.copytree(source, output, ignore=shutil.ignore_patterns('.*', '*.card.json'))
    templates = root / 'src' / 'templates'
    if templates.is_dir():
        template_output = root / 'public' / 'templates'
        if template_output.exists(): shutil.rmtree(template_output)
        shutil.copytree(templates, template_output)
    catalog = root / 'src' / 'generated' / 'catalog.json'
    catalog.parent.mkdir(parents=True, exist_ok=True)
    catalog.write_text(json.dumps(guides, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'Quiztats UI: {len(guides)} guía(s) catalogada(s).')
    return guides

if __name__ == '__main__':
    try: prepare()
    except (ValueError, OSError) as exc:
        print(f'Error de catálogo: {exc}', file=sys.stderr); sys.exit(1)
