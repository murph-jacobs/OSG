"""Generate SQLite reference DDL and ERDs. Exercise both pinned snapshots in memory."""
import json,sqlite3,subprocess
from pathlib import Path
out=Path('public/model')
groups=['''station name kind
position station x# y# crs valid_from
span station top# bottom# unit reference elevation_top#? elevation_bottom#? datum? purpose
sample station span? campaign collected clock? medium lab? qa
result sample chemical method? unit reported status value#? bound#? remark? flags? mdl#? rl#?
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
  cols=['batch TEXT REFERENCES snapshot NOT NULL','id TEXT NOT NULL','source_ref TEXT NOT NULL','payload TEXT NOT NULL']
  keys=['PRIMARY KEY(batch,id)']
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
(out/'model.sql').write_text(sql)
db.executescript(sql)
def load(f):return json.loads(Path('public/'+f).read_text())
def put(t,id,*v):
 vals=(b,str(id),str(id),json.dumps(row),*v)
 db.execute('insert into '+t+' values('+','.join('?'*len(vals))+')',vals)
for b in ['cape','pfas']:
 db.execute("insert into snapshot values(?,?,'1.0-rc1',?)",(b,b,'scripts/setup-demo.mjs @ b67b7d4'))
 if b=='cape':
  ids=set()
  for row in load('cape/locations.geojson')['features']:
   k=row['id'];ids.add(k);put('station',k,row['properties']['name'],row['properties']['site_type'])
   put('position',k,k,*row['geometry']['coordinates'],'GeoJSON CRS84','snapshot')
  for row in load('cape/screen_interval.json'):
   put('span',row['interval_id'],row['site_id'],row['top_ft'],row['bottom_ft'],'ft','land',row['top_m_ngvd29'],row['bottom_m_ngvd29'],'NGVD29','sampling')
  samples=set()
  for row in load('cape/result.json'):
   k=row['sample_id']
   if k not in samples:
    put('sample',k,row['site_id'],row['interval_id'],row['event_id'],row['sampled'],row['sample_time'],'see station',None,'export');samples.add(k)
   put('result',k+'/'+row['analyte_id'],k,row['analyte_id'],row['method_version'],row['unit'],row['reported'],'ND' if row['concentration']==None else 'DET',row['concentration'],row['upper_bound'],row['qualifier'],None,None,row['reporting_limit'])
  for row in load('cape/water_level.json'):
   k=row['site_id']
   if k not in ids:put('station',k,k,'unlocated');ids.add(k)
   put('head',row['reading_id'],k,row['measured'],row['depth_ft'],row['elevation_ft_ngvd29'],'ft','NGVD29','review')
 else:
  ids=set()
  for n,row in enumerate(load('pfas/samples.json')['samples']):
   k=row['id']
   if k not in ids:put('station',k,row['name'],row['type']);ids.add(k)
   put('position',n,k,row['lon'],row['lat'],row['datum'],row['date'])
   depth=row['depth'] or row['bottomCm']
   if depth:put('span',n,k,depth,depth,'ft' if row['depth'] else 'cm','land' if row['depth'] else 'bed',None,None,None,'point')
   put('sample',n,k,str(n) if depth else None,'PFAS',row['date'],row['time'],row['type'],row['lab'],'retain row')
   for chem,(v,q,f,m,l) in row['results'].items():
    assert q in ('','<')
    put('result',str(n)+'/'+chem,n,chem,None,row['units'],q+v,'ND' if q else 'DET',None if q else v,v if q else None,q,f,m or None,l or None)
 print(b,[db.execute('select count(*) from '+t+' where batch=?',(b,)).fetchone()[0] for t in ['station','position','span','sample','result','head']],db.execute("select count(*) from result where batch=? and status='ND'",(b,)).fetchone())
assert not db.execute('pragma foreign_key_check').fetchall()
print(db.execute("select count(*) from head join station on head.station=station.id and head.batch=station.batch where kind='unlocated'").fetchone())
