-- Each row counts violations. Publisher identifiers are integral and <=15 digits.
with samples as (
    select identifier(SampleNumber) sample_id, identifier(USGSSiteID) site_id,
           campaign(SamplingEvent) event_id, upper(SampleTypeCode) kind,
           strptime(Date,'%m/%d/%Y %H:%M:%S')::date sampled
    from raw.SamplingEventCodes
), published as (
    select sample_id,site_id,event_id,sample_type kind,sampled from field_sample
    union all
    select identifier(SampleNumber),identifier(USGSSiteID),campaign(SamplingEvent),
           upper(SampleTypeCode),strptime(Date,'%m/%d/%Y')::date
    from raw.QRY_QAQCSamplesFormatted
), chemistry as (
    select f.sample_id, analyte_id,
           if(analyte_id='nitrate',a.Nitrate_uM,a.Chloride_uM)::double v
    from field_sample f join raw.AnionAndNitrogenData a
    on f.sample_id=identifier(a.SampleNumber) cross join analyte
    where f.sample_type='P'
)
select 'sample keys' test, count(*)-count(distinct sample_id) failures from samples
union all select 'site keys',count(*)-count(distinct site_id) from location
union all select 'profile keys',count(*)-count(distinct identifier(SampleNumber)) from raw.ProfileDepthInfo
union all select 'analysis keys',count(*)-count(distinct identifier(SampleNumber)) from raw.AnionAndNitrogenData
union all select 'water keys',count(*)-count(distinct ID) from raw.WellWaterLevelData
union all select 'method keys',count(*)-count(distinct CodeVersion) from raw.AnionAndNitrogenAnalysisCodes
union all select 'query keys',count(*)-count(distinct sample_id) from published
union all select 'query linkage',count(*) from samples full join published using(sample_id,site_id,event_id,kind,sampled)
where samples.sample_id is null or published.sample_id is null
union all select 'sites',count(*) from samples anti join location using(site_id)
union all select 'water sites',count(*) from raw.WellWaterLevelData anti join location on identifier(SiteID)=site_id
union all select 'profiles',count(*) from raw.ProfileDepthInfo anti join samples on identifier(SampleNumber)=sample_id
union all select 'analyses',count(*) from raw.AnionAndNitrogenData anti join samples on identifier(SampleNumber)=sample_id
union all select 'methods',count(*) from raw.AnionAndNitrogenData anti join raw.AnionAndNitrogenAnalysisCodes using(CodeVersion)
union all select 'campaigns',count(*) from sampling_event full join
(select event_id,count(*) n,min(year(sampled)) y1,max(year(sampled)) y2 from samples group by event_id)
using(event_id) where total_samples is distinct from n or first_year<>y1 or last_year<>y2
union all select 'geometry', count(*) from field_sample f
join raw.SiteNetworkInfo s on f.site_id=identifier(s.USGSSiteID)
left join raw.ProfileDepthInfo p on f.sample_id=identifier(p.SampleNumber)
where top_ft is distinct from coalesce(p.DepthTopOfInterval_ftbls,s.DepthTopOfScreen_ftbls)::decimal(10,2)
or bottom_ft is distinct from coalesce(p.DepthBottomOfInterval_ftbls,s.DepthBottomOfScreen_ftbls)::decimal(10,2)
union all select 'intervals',count(*) from screen_interval where top_ft>bottom_ft
or top_m_ngvd29 is null or longitude is null or latitude is null
union all select 'results',count(*) from chemistry full join result using(sample_id,analyte_id)
where (v is null) <> (reported is null)
or (reported is not null and (reporting_limit is null or
    (v<=reporting_limit)<>(qualifier is not null) or
    concentration is distinct from if(v<=reporting_limit,null,v) or
    upper_bound is distinct from if(v<=reporting_limit,reporting_limit,null)))
