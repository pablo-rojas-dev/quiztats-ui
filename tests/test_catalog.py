import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from prepare_catalog import prepare

class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.source = self.root / 'guides'
        self.source.mkdir()
    def tearDown(self): self.temp.cleanup()
    def write(self, name, text):
        path = self.source / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
        return path
    def test_metadata_and_byte_preservation(self):
        p = self.write('java guía.html', '<html><head><title>Java &amp; SQL</title><meta name="description" content="Notas"><meta name="quiztats:tags" content="Java, java, SQL"><meta name="quiztats:color" content="#123ABC"><meta name="quiztats:updated" content="2026-12-16"></head><body><meta name="quiztats:category" content="No"><script>alert(1)</script></body></html>')
        g, = prepare(self.root)
        self.assertEqual(g['title'], 'Java & SQL'); self.assertNotIn('tags',g); self.assertNotIn('category',g); self.assertEqual(g['color'], '#123abc'); self.assertEqual(g['updated'], '2026-12-16')
        self.assertEqual(p.read_bytes(), (self.root/'public/guides/java guía.html').read_bytes())
    def test_card_override(self):
        p = self.write('a.html', '<title>Original</title>')
        self.write('a.html.card.json', '{"title":"Personalizado","color":"#4369B0","icon":"cloud","tags":"AWS, Java"}')
        g, = prepare(self.root)
        self.assertEqual((g['title'],g['color'],g['icon']), ('Personalizado','#4369b0','cloud'))
        self.assertEqual(p.read_bytes(), (self.root/'public/guides/a.html').read_bytes())
        self.assertFalse((self.root/'public/guides/a.html.card.json').exists())
    def test_svg_override(self):
        import json
        self.write('a.html','<title>A</title>')
        svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0L24 24" stroke="black"/></svg>'
        self.write('a.html.card.json',json.dumps({'svg':svg}))
        g,=prepare(self.root)
        self.assertEqual(g['iconSvg'],svg)
        self.write('a.html.card.json',json.dumps({'svg':'<svg><script>alert(1)</script></svg>'}))
        with self.assertRaises(ValueError): prepare(self.root)
    def test_fallbacks_and_invalid_fields(self):
        self.write('mi-guia.html', '<head><meta name="quiztats:color" content="red"><meta name="quiztats:icon" content="https://bad.svg"><meta name="quiztats:updated" content="2026-02-30"></head>')
        warnings=[]; g,=prepare(self.root,warnings.append)
        self.assertEqual(g['title'],'Mi Guia'); self.assertEqual(g['icon'],'book-open'); self.assertEqual(g['color'],'#64748b'); self.assertIsNone(g['updated']); self.assertEqual(len(warnings),3)
    def test_nested_svg_and_hidden(self):
        self.write('_assets/icon.svg','<svg/>'); self.write('sub/a.html','<head><meta name="quiztats:icon" content="../_assets/icon.svg"><meta name="quiztats:title" content="Otro"></head>'); self.write('hide.html','<head><meta name="quiztats:catalog" content="false"></head>'); self.write('_assets/help.html','<title>Auxiliar</title>'); self.write('.secret','secret')
        g,=prepare(self.root); self.assertEqual(g['iconPath'],'guides/_assets/icon.svg'); self.assertEqual(g['id'],'sub/a.html'); self.assertEqual(g['title'],'Otro'); self.assertTrue((self.root/'public/guides/hide.html').exists()); self.assertFalse((self.root/'public/guides/.secret').exists())
    def test_deletion_and_empty_catalog(self):
        p=self.write('a.html','<title>A</title>'); prepare(self.root); p.unlink(); self.assertEqual(prepare(self.root),[]); self.assertFalse((self.root/'public/guides/a.html').exists())
    def test_reject_symlink_and_bad_encoding(self):
        p=self.source/'bad.html'; p.write_bytes(b'\xff');
        with self.assertRaises(ValueError): prepare(self.root)
        p.unlink(); p.symlink_to('/etc/passwd')
        with self.assertRaises(ValueError): prepare(self.root)

if __name__=='__main__': unittest.main()
