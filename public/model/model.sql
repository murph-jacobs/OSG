PRAGMA foreign_keys=ON;
CREATE TABLE snapshot (batch TEXT PRIMARY KEY, project TEXT NOT NULL, version TEXT NOT NULL, manifest TEXT NOT NULL);
CREATE TABLE station (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY(batch,id)
);
CREATE TABLE position (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  station TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  crs TEXT NOT NULL,
  valid_from TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE span (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  station TEXT NOT NULL,
  top REAL NOT NULL,
  bottom REAL NOT NULL,
  unit TEXT NOT NULL,
  reference TEXT NOT NULL,
  elevation_top REAL,
  elevation_bottom REAL,
  datum TEXT,
  purpose TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE sample (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  station TEXT NOT NULL,
  span TEXT,
  campaign TEXT NOT NULL,
  collected TEXT NOT NULL,
  clock TEXT,
  medium TEXT NOT NULL,
  lab TEXT,
  qa TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE result (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  sample TEXT NOT NULL,
  chemical TEXT NOT NULL,
  method TEXT,
  unit TEXT NOT NULL,
  reported TEXT NOT NULL,
  status TEXT NOT NULL,
  value REAL,
  bound REAL,
  remark TEXT,
  flags TEXT,
  mdl REAL,
  rl REAL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,sample) REFERENCES sample(batch,id),
  CHECK ((status='ND' AND value IS NULL AND bound IS NOT NULL) OR (status='DET' AND value IS NOT NULL AND bound IS NULL))
);
CREATE TABLE head (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  station TEXT NOT NULL,
  measured TEXT NOT NULL,
  depth REAL,
  elevation REAL,
  unit TEXT NOT NULL,
  datum TEXT NOT NULL,
  status TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE completion (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  station TEXT NOT NULL,
  installed TEXT,
  reference TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE segment (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  completion TEXT NOT NULL,
  span TEXT NOT NULL,
  material TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,completion) REFERENCES completion(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE lithology (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  span TEXT NOT NULL,
  description TEXT NOT NULL,
  code TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE aquifer (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  name TEXT NOT NULL,
  definition TEXT NOT NULL,
  PRIMARY KEY(batch,id)
);
CREATE TABLE assignment (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  span TEXT NOT NULL,
  aquifer TEXT NOT NULL,
  run TEXT NOT NULL,
  confidence TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id),
  FOREIGN KEY(batch,aquifer) REFERENCES aquifer(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE criterion (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  chemical TEXT NOT NULL,
  medium TEXT NOT NULL,
  pathway TEXT NOT NULL,
  threshold REAL NOT NULL,
  unit TEXT NOT NULL,
  effective TEXT NOT NULL,
  authority TEXT NOT NULL,
  PRIMARY KEY(batch,id)
);
CREATE TABLE run (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  method TEXT NOT NULL,
  revision TEXT NOT NULL,
  parameters TEXT NOT NULL,
  approval TEXT NOT NULL,
  reviewer TEXT,
  PRIMARY KEY(batch,id)
);
CREATE TABLE input_record (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  run TEXT NOT NULL,
  entity TEXT NOT NULL,
  record_id TEXT NOT NULL,
  role TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE product (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  run TEXT NOT NULL,
  kind TEXT NOT NULL,
  uri TEXT NOT NULL,
  digest TEXT NOT NULL,
  crs TEXT NOT NULL,
  datum TEXT,
  units TEXT,
  valid_time TEXT,
  uncertainty TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE feature (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  product TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,product) REFERENCES product(batch,id)
);
CREATE TABLE connection (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  feature TEXT NOT NULL,
  target TEXT NOT NULL,
  role TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,feature) REFERENCES feature(batch,id),
  FOREIGN KEY(batch,target) REFERENCES feature(batch,id)
);
CREATE TABLE workspace (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL,
  settings TEXT NOT NULL,
  PRIMARY KEY(batch,id)
);
CREATE TABLE exhibit (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  payload TEXT NOT NULL,
  workspace TEXT NOT NULL,
  product TEXT NOT NULL,
  caption TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,workspace) REFERENCES workspace(batch,id),
  FOREIGN KEY(batch,product) REFERENCES product(batch,id)
);
