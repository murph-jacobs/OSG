"""Generate SQLite reference DDL and ERDs. Exercise both pinned snapshots in memory."""
import json,sqlite3,subprocess
from pathlib import Path
out=Path('public/model')
groups=['''project name settings
facility project name
source_record namespace locator payload
station facility name kind
position station x# y# crs observed_on? raw_x raw_y
span station top# bottom# unit reference elevation_top#? elevation_bottom#? datum? purpose raw_top raw_bottom
sample station position span? campaign collected clock? medium lab? qa
lab_test sample lab? source_test?
result sample lab_test revision chemical method? unit reported status value#? bound#? remark? flags? mdl#? rl#? raw_mdl? raw_rl?
height_obs sample raw_height unit datum? reference
transformation method revision grid_uri digest
resolution height_obs transformation elevation# datum decision reviewer
survey run measured datum
membership survey head decision reason
validation run metric outcome reviewer
head station measured depth#? elevation#? unit datum status''',
'''completion station installed? reference
segment completion span material
lithology span description code?
aquifer name definition
assignment span aquifer run confidence
criterion chemical medium pathway threshold# unit effective authority
run method revision parameters approval reviewer?
input_record run entity record_id role
product run kind uri digest crs datum? units? valid_time? uncertainty?
feature product kind name
connection feature target role
workspace owner kind settings
exhibit workspace product caption''']
db=sqlite3.connect(':memory:')
sql='PRAGMA foreign_keys=ON;\n'
entities={l.split()[0] for g in groups for l in g.splitlines()}
sql+='CREATE TABLE snapshot (batch TEXT PRIMARY KEY, project TEXT NOT NULL, version TEXT NOT NULL, manifest TEXT NOT NULL);\n'
for i,g in enumerate(groups):
 dot='digraph G {rankdir=LR;bgcolor="transparent";nodesep=.28;ranksep=.48;node[shape=record,style="rounded,filled",fontname="Helvetica",fontsize=13,color="#5eaca7",fillcolor="#e1f7f3",fontcolor="#113c50",margin=".15,.09"];edge[color="#398883",arrowsize=.7];'
 for line in g.splitlines():
  name,*fields=line.split()
  cols=['batch TEXT REFERENCES snapshot NOT NULL','id TEXT NOT NULL','source_record TEXT NOT NULL']
  keys=['PRIMARY KEY(batch,id)']
  if name=='source_record':
   cols.pop()
   keys.append('UNIQUE(batch,namespace,locator)')
  else:
   keys.append('FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)')
  if name in ('position','span'):keys.append('UNIQUE(batch,id,station)')
  if name=='span':keys.append('CHECK(bottom >= top)')
  if name=='sample':
   for ref in ('position','span'):
    keys.append(f'FOREIGN KEY(batch,{ref},station) REFERENCES {ref}(batch,id,station)')
  if name=='lab_test':keys.append('UNIQUE(batch,id,sample)')
  if name=='result':
   keys.extend(['FOREIGN KEY(batch,lab_test,sample) REFERENCES lab_test(batch,id,sample)','UNIQUE(batch,lab_test,chemical,revision)'])
  if name=='membership':keys.append('UNIQUE(batch,survey,head)')
  for f in fields:
   k=f.rstrip('#?')
   cols.append(k+(' REAL' if '#' in f else ' TEXT')+('' if '?' in f else ' NOT NULL'))
   parent='feature' if k=='target' else k
   if parent in entities:
    keys.append(f'FOREIGN KEY(batch,{k}) REFERENCES {parent}(batch,id)')
    dot+=f'{parent}->{name}'+('[style=dashed]' if '?' in f else '')+';'
  if name=='result':keys.append("CHECK ((status='ND' AND value IS NULL AND bound IS NOT NULL) OR (status='DET' AND value IS NOT NULL AND bound IS NULL))")
  sql+='CREATE TABLE '+name+' (\n  '+',\n  '.join(cols+keys)+'\n);\n'
  dot+=name+'[label="{'+name.upper()+'|'+ '\\l'.join(f.replace('#','') for f in fields[:3])+'}"];'
 (out/f'erd{i}.svg').write_bytes(subprocess.check_output(['dot','-Tsvg'],input=(dot+'}').encode()))
for table,fields in [('position','station,observed_on'),('sample','station,collected'),('sample','position'),('head','station,measured'),('result','sample,chemical'),('result','chemical,status'),('height_obs','sample')]:
 sql+=f"CREATE INDEX ix_{table}_{fields.split(',')[0]} ON {table}(batch,{fields});\n"
sql+="""CREATE VIEW mapped_result AS
SELECT r.*, s.station, s.position, s.span, s.collected, p.x, p.y, p.crs
FROM result r JOIN sample s ON s.batch=r.batch AND s.id=r.sample
JOIN position p ON p.batch=s.batch AND p.id=s.position AND p.station=s.station;
"""
(out/'model.sql').write_text(sql)
db.executescript(sql)
def load(f):return json.loads(Path('public/'+f).read_text())
def source(namespace, locator, content):
 global ref
 ref=f'{namespace}/{locator}'
 db.execute('insert into source_record values(?,?,?,?,?)',
            (b,ref,namespace,str(locator),json.dumps(content)))
def put(t,id,*v):
 vals=(b,str(id),ref,*v)
 db.execute('insert into '+t+' values('+','.join('?'*len(vals))+')',vals)
for b in ['cape','pfas']:
 db.execute("insert into snapshot values(?,?,'1.0-rc2',?)",(b,b,'scripts/setup-demo.mjs @ b67b7d4'))
 source('manifest',b,{'demo':True})
 put('project',b,b,'{}')
 put('facility',b,b,'Cape Cod demonstration grouping')
 if b=='cape':
  ids=set()
  for row in load('cape/locations.geojson')['features']:
   k=row['id'];ids.add(k);source('locations',k,row);put('station',k,b,row['properties']['name'],row['properties']['site_type'])
   put('position',k,k,*row['geometry']['coordinates'],'GeoJSON CRS84',None,*map(str,row['geometry']['coordinates']))
  for row in load('cape/screen_interval.json'):
   source('interval',row['interval_id'],row)
   put('span',row['interval_id'],row['site_id'],row['top_ft'],row['bottom_ft'],'ft','land',row['top_m_ngvd29'],row['bottom_m_ngvd29'],'NGVD29','sampling',str(row['top_ft']),str(row['bottom_ft']))
  samples=set()
  for row in load('cape/result.json'):
   k=row['sample_id']
   rid=k+'/'+row['analyte_id']
   source('result',rid,row)
   if k not in samples:
    put('sample',k,row['site_id'],row['site_id'],row['interval_id'],row['event_id'],row['sampled'],row['sample_time'],'see station',None,'export');samples.add(k)
   put('lab_test',rid,k,None,None)
   put('result',rid,k,rid,'snapshot',row['analyte_id'],row['method_version'],row['unit'],row['reported'],'ND' if row['concentration']==None else 'DET',row['concentration'],row['upper_bound'],row['qualifier'],None,None,row['reporting_limit'],None,str(row['reporting_limit']))
  for row in load('cape/water_level.json'):
   k=row['site_id']
   source('water',row['reading_id'],row)
   if k not in ids:put('station',k,b,k,'unlocated');ids.add(k)
   put('head',row['reading_id'],k,row['measured'],row['depth_ft'],row['elevation_ft_ngvd29'],'ft','NGVD29','review')
  wells=json.loads(Path('head1995.json').read_text())['wells']
  source('review','head1995',wells)
  put('run','heads','nine-well demonstration','UX10D','head1995.json','demo',None)
  put('survey','1995','heads','1995-09-27','NGVD29')
  for well in wells:
   [(reading,)]=db.execute("select id from head where batch=? and station=? and measured='1995-09-27' and elevation=?",(b,well['id'],well['head']))
   put('membership',well['id'],'1995',reading,'included','Published nine-well subset')
 else:
  ids=set()
  for n,row in enumerate(load('pfas/samples.json')['samples']):
   k=row['id']
   source('samples',n,row)
   n=json.dumps([row[f] for f in ('id','date','time','depth','bottomCm','lab')],separators=(',',':'))
   if k not in ids:put('station',k,b,row['name'],row['type']);ids.add(k)
   put('position',n,k,row['lon'],row['lat'],row['datum'],row['date'],row['lon'],row['lat'])
   depth=row['depth'] or row['bottomCm']
   if depth:put('span',n,k,depth,depth,'ft' if row['depth'] else 'cm','land' if row['depth'] else 'bed',None,None,None,'point',depth,depth)
   put('sample',n,k,n,str(n) if depth else None,'PFAS',row['date'],row['time'],row['type'],row['lab'],'retain row')
   if row['altitude']:put('height_obs',n,n,row['altitude'],'ft',row['vertical'] or None,'source altitude')
   put('lab_test',n,n,row['lab'],None)
   for chem,(v,q,f,m,l) in row['results'].items():
    assert q in ('','<')
    put('result',str(n)+'/'+chem,n,n,'snapshot',chem,None,row['units'],q+v,'ND' if q else 'DET',None if q else v,v if q else None,q,f,m or None,l or None,m or None,l or None)
 print(b,[db.execute('select count(*) from '+t+' where batch=?',(b,)).fetchone()[0] for t in ['station','position','span','sample','result','head']],db.execute("select count(*) from result where batch=? and status='ND'",(b,)).fetchone())
assert not db.execute('pragma foreign_key_check').fetchall()
print(db.execute("select count(*) from head join station on head.station=station.id and head.batch=station.batch where kind='unlocated'").fetchone())

def one(sql):
 return db.execute(sql).fetchone()

for batch,total in [('cape',31888),('pfas',28853)]:
 assert db.execute("select count(*),count(distinct id) from mapped_result where batch=?",(batch,)).fetchone()==(total,total)
assert one('select count(*),count(datum) from height_obs')==(611,588)
assert one("select count(*),count(rl),sum(rl!=bound) from result where batch='pfas' and status='ND'")==(21017,20081,3731)
assert one("select count(*) from membership")== (9,)
assert one("select count(*) from source_record where batch='pfas' and namespace='samples'")== (921,)
for payload,chem,reported,flags,mdl,rl,x,y in db.execute("""
 SELECT c.payload,m.chemical,m.reported,m.flags,m.raw_mdl,m.raw_rl,p.raw_x,p.raw_y
 FROM mapped_result m JOIN source_record c ON c.batch=m.batch AND c.id=m.source_record
 JOIN position p ON p.batch=m.batch AND p.id=m.position WHERE m.batch='pfas'"""):
 row=json.loads(payload)
 v,q,f,d,l=row['results'][chem]
 assert (reported,flags,mdl,rl,x,y)==(q+v,f,d or None,l or None,row['lon'],row['lat'])
for table,col,parent in [('sample','position','position'),('sample','span','span'),('result','lab_test','lab_test')]:
 db.execute('SAVEPOINT invalid_link')
 try:
  if table=='result':db.execute("UPDATE result SET revision='probe' WHERE rowid=(SELECT max(rowid) FROM result WHERE batch='cape')")
  db.execute(f"UPDATE {table} SET {col}=(SELECT id FROM {parent} WHERE batch='cape' LIMIT 1) WHERE batch='cape' AND rowid=(SELECT max(rowid) FROM {table} WHERE batch='cape')")
 except sqlite3.IntegrityError as e:
  assert 'FOREIGN KEY' in str(e)
 else:
  raise AssertionError(col)
 finally:
  db.execute('ROLLBACK TO invalid_link')
  db.execute('RELEASE invalid_link')
print('RC2 mapped identities, original PFAS tuples, survey and negative relationship checks passed')
