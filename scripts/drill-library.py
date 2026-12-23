"""Rebuild one synthetic saved item in a second, fresh local D1 and R2 store."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import json
import hashlib
import subprocess

temp = Path(os.environ['PIANORA_TEST_DIR'])
cfg = Path(os.environ['PIANORA_TEST_CONFIG'])
config = json.loads(cfg.read_text())
assert config["d1_databases"][-1]["database_id"]=="00000000-0000-4000-8000-000000000001"
source = temp/'state'
restore = temp/'restore'
assert not restore.exists()
def local(path,*args):
    return subprocess.check_output(['node_modules/.bin/wrangler',*args,'--local','--persist-to',path,'-c',cfg])
def query(path,sql):
    return json.loads(local(path,'d1','execute','DB','--command',sql,'--json'))[0]['results']

sql = "SELECT * FROM saved_scores WHERE user_id='user_owner' AND ready=1 AND filename='score.ly' AND audio_sha256 IS NULL LIMIT 1"
row = query(source,sql)[0]
assert row['share_id'] is None and row['title']=='Clerk E2E'
local(restore,'d1','migrations','apply','DB')
def restore_part(part):
    key = 'pianora-private-scores/user_owner/'+row['id']+'/'+part
    backup,checked = temp/(part+'.backup'),temp/(part+'.restored')
    local(source,'r2','object','get',key,'--file',backup)
    local(restore,'r2','object','put',key,'--file',backup)
    local(restore,'r2','object','get',key,'--file',checked)
    assert backup.read_bytes()==checked.read_bytes() and checked.stat().st_size
    return part, hashlib.sha256(backup.read_bytes()).hexdigest()

with ThreadPoolExecutor(max_workers=2) as pool:
    objects = dict(pool.map(restore_part, ('source', 'performance')))
# Only use fixture values, and publish metadata after restoring the objects.
import sqlite3
with sqlite3.connect(':memory:') as conn:
    values = ','.join(conn.execute('SELECT quote(?)',(v,)).fetchone()[0] for v in row.values())
query(restore,'INSERT INTO saved_scores('+','.join(row)+') VALUES('+values+')')
assert query(restore,sql)==[row]
out = Path('artifacts/release')
out.mkdir(parents=True,exist_ok=True)
(out/'recovery.json').write_text(json.dumps({'local_only':True,'row_matched':True,'restored_objects_sha256':objects},indent=2)+'\n')
print('Restored a synthetic row and both objects in a second local store')
