'''Rebuild the SM validation download from the pinned public snapshot.'''
import json
import pandas as pd
import numpy as np
from scipy.cluster.hierarchy import fclusterdata

results=pd.DataFrame(json.load(open('public/cape/result.json')))
s=pd.DataFrame(json.load(open('public/cape/screen_interval.json')))
# Straight demonstration route, matching checkfield.mjs
c=np.cos(np.deg2rad((41.635544+41.6401725)/2))
dx,dy=-.0073659*c,.0046285
t=(((s.longitude+70.5391042)*c*dx+(s.latitude-41.635544)*dy)/(dx**2+dy**2)).clip(0,1)
s['station']=799.7372834018639*t
lat=np.deg2rad(s.latitude)
ref=np.deg2rad(41.635544+dy*t)
s['offset']=6371008.8*np.arccos(np.clip(np.sin(lat)*np.sin(ref)+np.cos(lat)*np.cos(ref)*np.cos(np.deg2rad(s.longitude+70.5391042+.0073659*t)),-1,1))
rows=[]
for analyte in ['nitrate','chloride']:
    d=results.query("event_id=='QW2016' and analyte_id==@analyte").merge(s.drop(columns='site_id'),on='interval_id',validate='many_to_one')
    d['z']=(d.top_m_ngvd29+d.bottom_m_ngvd29)/2
    d['x']=(d.longitude+70.5)*83100;d['y']=(d.latitude-41.6)*111195
    d['block']=fclusterdata(d[['x','y']],10,criterion='distance',method='single')
    d=d[d.offset<=25].sort_values('station').reset_index(drop=True)
    assert d.interval_id.is_unique and d.z.notna().all() and (d.loc[d.concentration.isna(),'upper_bound']==2).all()
    order=d.groupby('block').station.mean().sort_values().index.tolist()
    S,Z,X,Y,V,B=[d[c].to_numpy() for c in ['station','z','x','y','concentration','block']]
    def calc(s,z,held=(),actual=None,scale=10):
        x,y=actual or ((-.0391042-.0073659*s/799.7372834018639)*83100,(.035544+.0046285*s/799.7372834018639)*111195)
        h=(X-x)**2+(Y-y)**2
        mask=(abs(S-s)<=100)&(abs(Z-z)<=3)&(h<=22500)
        if held:mask &= ~np.isin(B,held)
        dist=h+(scale*(Z-z))**2
        ids=[]
        for j in np.argsort(np.where(mask,dist,np.inf),kind='stable'):
            if not mask[j]:break
            if B[j] not in B[ids]:ids.append(j)
            if len(ids)==4:break
        if len(ids)<3 or not min(S[ids])<s<max(S[ids]):return {}
        v=V[ids];w=1/np.maximum(dist[ids],1e-12);w/=sum(w)
        def log(k):return np.expm1(w@np.log1p(np.nan_to_num(v,nan=k)))
        a=np.nan_to_num(v,nan=1.)
        return dict(low=log(0.),mid=log(1.),upper=log(2.),raw=w@a,nearest=a[0],median=np.median(a),groups=len(ids))

    for i,r in d.iterrows():
        k=order.index(r.block)
        for mode in ['single','pairs']:
            held=order[k//2*2:k//2*2+2] if mode=='pairs' else [r.block]
            pred=calc(r.station,r.z,held,(r.x,r.y) if analyte=='chloride' else None)
            rows.append(dict(analyte=analyte,test=mode,fold=order.index(held[0]),interval=r.interval_id,station_m=r.station,elevation_m=r.z,reported=r.reported,estimated=pred.get('mid'),lower_scenario=pred.get('low'),upper_scenario=pred.get('upper')))
a=pd.DataFrame(rows)
assert len(a)==1072
for (name,test),g in a.groupby(['analyte','test']):
    f=g.dropna()
    assert len(f)==(109 if test=='single' else 56)
    obs=pd.to_numeric(f.reported,errors='coerce')
    y=f.estimated
    threshold=100 if name=='nitrate' else 500
    print(name,test,len(f),f.fold.nunique(),(obs-y).abs().fillna((y-2).clip(lower=0)).mean(),(obs>=threshold).sum(),((obs>=threshold)&(y>=threshold)).sum(), (np.digitize(obs.fillna(0),[50,100,250,500])==np.digitize(y,[50,100,250,500])).mean())
a.to_csv('public/methods/holdouts.csv',index=False,float_format='%.8f')
