"""Bundle data and fitted coefficients for a static, offline-capable demo."""
import json
from pathlib import Path
from engine import Engine, FEATURES, RULES

def build():
    e = Engine()
    fields = list(e.rows[0])
    payload = dict(fields=fields,rows=[list(row.values()) for row in e.rows[e.first:]],
                   center=e.center.tolist(),w=e.w.tolist(),trees=e.forest.trees,
                   normalizer=e.forest.c[256],features=FEATURES,rules=RULES,report=e.report,
                   scores=e.outputs['hybrid'][e.first:].tolist())
    path = Path(__file__).parent/'site'
    path.mkdir(exist_ok=True)
    (path/'ledger.js').write_text('const DATA='+json.dumps(payload,default=lambda x:x.item(),separators=(',',':'))+';',encoding='utf8')
    print(e.report)

if __name__ == '__main__':
    build()
