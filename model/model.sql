PRAGMA foreign_keys=ON;
CREATE TABLE snapshot (batch TEXT PRIMARY KEY, project TEXT NOT NULL, version TEXT NOT NULL, manifest TEXT NOT NULL);
CREATE TABLE project (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  name TEXT NOT NULL,
  settings TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE facility (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  project TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,project) REFERENCES project(batch,id)
);
CREATE TABLE source_record (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  namespace TEXT NOT NULL,
  locator TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  UNIQUE(batch,namespace,locator)
);
CREATE TABLE station (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  facility TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,facility) REFERENCES facility(batch,id)
);
CREATE TABLE position (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  station TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  crs TEXT NOT NULL,
  observed_on TEXT,
  raw_x TEXT NOT NULL,
  raw_y TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  UNIQUE(batch,id,station),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE span (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  station TEXT NOT NULL,
  top REAL NOT NULL,
  bottom REAL NOT NULL,
  unit TEXT NOT NULL,
  reference TEXT NOT NULL,
  elevation_top REAL,
  elevation_bottom REAL,
  datum TEXT,
  purpose TEXT NOT NULL,
  raw_top TEXT NOT NULL,
  raw_bottom TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  UNIQUE(batch,id,station),
  CHECK(bottom >= top),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE sample (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  station TEXT NOT NULL,
  position TEXT NOT NULL,
  span TEXT,
  campaign TEXT NOT NULL,
  collected TEXT NOT NULL,
  clock TEXT,
  medium TEXT NOT NULL,
  lab TEXT,
  qa TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,position,station) REFERENCES position(batch,id,station),
  FOREIGN KEY(batch,span,station) REFERENCES span(batch,id,station),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id),
  FOREIGN KEY(batch,position) REFERENCES position(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE lab_test (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  sample TEXT NOT NULL,
  lab TEXT,
  source_test TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  UNIQUE(batch,id,sample),
  FOREIGN KEY(batch,sample) REFERENCES sample(batch,id)
);
CREATE TABLE result (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  sample TEXT NOT NULL,
  lab_test TEXT NOT NULL,
  revision TEXT NOT NULL,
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
  raw_mdl TEXT,
  raw_rl TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,lab_test,sample) REFERENCES lab_test(batch,id,sample),
  UNIQUE(batch,lab_test,chemical,revision),
  FOREIGN KEY(batch,sample) REFERENCES sample(batch,id),
  FOREIGN KEY(batch,lab_test) REFERENCES lab_test(batch,id),
  CHECK ((status='ND' AND value IS NULL AND bound IS NOT NULL) OR (status='DET' AND value IS NOT NULL AND bound IS NULL))
);
CREATE TABLE height_obs (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  sample TEXT NOT NULL,
  raw_height TEXT NOT NULL,
  unit TEXT NOT NULL,
  datum TEXT,
  reference TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,sample) REFERENCES sample(batch,id)
);
CREATE TABLE transformation (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  method TEXT NOT NULL,
  revision TEXT NOT NULL,
  grid_uri TEXT NOT NULL,
  digest TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE resolution (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  height_obs TEXT NOT NULL,
  transformation TEXT NOT NULL,
  elevation REAL NOT NULL,
  datum TEXT NOT NULL,
  decision TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,height_obs) REFERENCES height_obs(batch,id),
  FOREIGN KEY(batch,transformation) REFERENCES transformation(batch,id)
);
CREATE TABLE survey (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  run TEXT NOT NULL,
  measured TEXT NOT NULL,
  datum TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE membership (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  survey TEXT NOT NULL,
  head TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  UNIQUE(batch,survey,head),
  FOREIGN KEY(batch,survey) REFERENCES survey(batch,id),
  FOREIGN KEY(batch,head) REFERENCES head(batch,id)
);
CREATE TABLE validation (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  run TEXT NOT NULL,
  metric TEXT NOT NULL,
  outcome TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE head (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  station TEXT NOT NULL,
  measured TEXT NOT NULL,
  depth REAL,
  elevation REAL,
  unit TEXT NOT NULL,
  datum TEXT NOT NULL,
  status TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE completion (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  station TEXT NOT NULL,
  installed TEXT,
  reference TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,station) REFERENCES station(batch,id)
);
CREATE TABLE segment (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  completion TEXT NOT NULL,
  span TEXT NOT NULL,
  material TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,completion) REFERENCES completion(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE lithology (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  span TEXT NOT NULL,
  description TEXT NOT NULL,
  code TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id)
);
CREATE TABLE aquifer (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  name TEXT NOT NULL,
  definition TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE assignment (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  span TEXT NOT NULL,
  aquifer TEXT NOT NULL,
  run TEXT NOT NULL,
  confidence TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,span) REFERENCES span(batch,id),
  FOREIGN KEY(batch,aquifer) REFERENCES aquifer(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE criterion (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  chemical TEXT NOT NULL,
  medium TEXT NOT NULL,
  pathway TEXT NOT NULL,
  threshold REAL NOT NULL,
  unit TEXT NOT NULL,
  effective TEXT NOT NULL,
  authority TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE run (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  method TEXT NOT NULL,
  revision TEXT NOT NULL,
  parameters TEXT NOT NULL,
  approval TEXT NOT NULL,
  reviewer TEXT,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE input_record (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  run TEXT NOT NULL,
  entity TEXT NOT NULL,
  record_id TEXT NOT NULL,
  role TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE product (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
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
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,run) REFERENCES run(batch,id)
);
CREATE TABLE feature (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  product TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,product) REFERENCES product(batch,id)
);
CREATE TABLE connection (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  feature TEXT NOT NULL,
  target TEXT NOT NULL,
  role TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,feature) REFERENCES feature(batch,id),
  FOREIGN KEY(batch,target) REFERENCES feature(batch,id)
);
CREATE TABLE workspace (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL,
  settings TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id)
);
CREATE TABLE exhibit (
  batch TEXT REFERENCES snapshot NOT NULL,
  id TEXT NOT NULL,
  source_record TEXT NOT NULL,
  workspace TEXT NOT NULL,
  product TEXT NOT NULL,
  caption TEXT NOT NULL,
  PRIMARY KEY(batch,id),
  FOREIGN KEY(batch,source_record) REFERENCES source_record(batch,id),
  FOREIGN KEY(batch,workspace) REFERENCES workspace(batch,id),
  FOREIGN KEY(batch,product) REFERENCES product(batch,id)
);
CREATE INDEX ix_position_station ON position(batch,station,observed_on);
CREATE INDEX ix_sample_station ON sample(batch,station,collected);
CREATE INDEX ix_sample_position ON sample(batch,position);
CREATE INDEX ix_head_station ON head(batch,station,measured);
CREATE INDEX ix_result_sample ON result(batch,sample,chemical);
CREATE INDEX ix_result_chemical ON result(batch,chemical,status);
CREATE INDEX ix_height_obs_sample ON height_obs(batch,sample);
CREATE VIEW mapped_result AS
SELECT r.*, s.station, s.position, s.span, s.collected, p.x, p.y, p.crs
FROM result r JOIN sample s ON s.batch=r.batch AND s.id=r.sample
JOIN position p ON p.batch=s.batch AND p.id=s.position AND p.station=s.station;
