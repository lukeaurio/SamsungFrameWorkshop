import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from televisions import registry, model_source, validate
from build import schema, configure
from check_photos import missing_photos


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self.base=registry()[50]

    def test_another_series_same_diagonal(self):
        with TemporaryDirectory() as path:
            folder=Path(path)
            def add(r):
                (folder/f"{r['series']}-{r['diagonal_inches']}.json").write_text(json.dumps(r))
            add(self.base)
            old=model_source(folder)
            add(dict(self.base,id=999,series='EXAMPLE',width_mm=1150))
            new=model_source(folder)
            self.assertNotEqual(new,old)
            self.assertEqual(schema(new)['tv']['options']['999'],'50in EXAMPLE')
            self.assertIn('tv = 999;',configure(new,{'tv':999}))
            self.assertIn('[999, 1150,',new)
            add(dict(self.base,series='EXAMPLE'))
            with self.assertRaisesRegex(ValueError,'duplicate id'):
                registry(folder)

    def test_bad_dimensions(self):
        for change in [dict(sensor_right_mm=9999),dict(depth_mm=0),dict(width_mm=False),
                       dict(source='invalid'),dict(id=0),dict(height_mm=float('nan'))]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate(dict(self.base,**change))

    def test_evidence(self):
        url='https://github.com/user-attachments/assets/12345678-abcd-abcd-abcd-123456789012'
        body='### LS03FA-50\r\n![frame]('+url+')\r\n'
        self.assertFalse(missing_photos(body,['LS03FA-50']))
        self.assertTrue(missing_photos('<!--'+body+'-->',['LS03FA-50']))
        self.assertTrue(missing_photos('', ['LS03FA-50']))
        second='### EXAMPLE-50\n<img width="500" src="'+url+'" />'
        self.assertFalse(missing_photos(second,['EXAMPLE-50']))
        self.assertEqual(missing_photos(body+second,['LS03FA-50','EXAMPLE-50']),['EXAMPLE-50'])
        self.assertFalse(missing_photos('',[]))
