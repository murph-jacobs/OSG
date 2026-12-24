create macro identifier(x) as (x::bigint::varchar);
create macro campaign(x) as upper(trim(x));

create view sampling_event as
select campaign(SamplingEvent) event_id, SamplingEvent as event_label,
       StartDate::integer first_year, EndDate::integer last_year,
       NumberOfTotalSamples::integer total_samples
from raw.QRY_SummarySamplingEvents;

create view location as
select identifier(USGSSiteID) site_id, SiteName site_name, IntervalType site_type,
       Easting_NAD83::double easting_m, Northing_NAD83::double northing_m,
       LandSurfaceAltitude_ftmsl::double land_ft_ngvd29, longitude, latitude
from raw.SiteNetworkInfo left join coordinates on identifier(USGSSiteID)=site_id;

create view field_sample as
with base as (
    select identifier(SampleNumber) sample_id, identifier(USGSSiteID) site_id,
           campaign(SamplingEvent) event_id, strptime(Date,'%m/%d/%Y')::date sampled,
           Time sample_time, upper(SampleTypeCode) sample_type,
           DepthTopOfInterval_ftbls::decimal(10,2) top_ft,
           DepthBottomOfInterval_ftbls::decimal(10,2) bottom_ft,
           Nitrate_uM nitrate, Chloride_uM chloride
    from raw."QRY_QWSamplesFormatted_v1.1"
)
select *, site_id || '/' || top_ft::varchar || '/' || bottom_ft::varchar interval_id
from base;

create view screen_interval as
select distinct interval_id, site_id, site_type, top_ft, bottom_ft,
       round((land_ft_ngvd29-top_ft)*0.3048,6) top_m_ngvd29,
       round((land_ft_ngvd29-bottom_ft)*0.3048,6) bottom_m_ngvd29,
       longitude, latitude
from field_sample join location using(site_id)
where interval_id is not null and sample_type='P';

create view analyte as
select * from (values ('nitrate','µmol/L'),('chloride','µmol/L')) t(analyte_id,unit);

create view result as
with paired as (
    select sample_id, site_id, interval_id, event_id, sampled, sample_time,
           analyte_id, unit, a.CodeVersion method_version,
           if(analyte_id='nitrate',nitrate,chloride) reported,
           if(analyte_id='nitrate',c.Nitrate_uM_RL,c.Chloride_uM_RL)::double reporting_limit
    from field_sample f cross join analyte
    left join raw.AnionAndNitrogenData a on sample_id=identifier(a.SampleNumber)
    left join raw.AnionAndNitrogenAnalysisCodes c using(CodeVersion)
    where sample_type='P'
)
select *, if(reported like '<%', '<', null) qualifier,
       if(reported like '<%', null, reported::double) concentration,
       if(reported like '<%', substr(reported,2)::double, null) upper_bound
from paired where reported is not null;

create view interval_history as
select interval_id, analyte_id, count(*) observations, count(distinct sampled) sampling_days,
       min(sampled) first_date, max(sampled) last_date
from result where interval_id is not null group by all;

create view water_level as
select site_id, ID::integer reading_id,
       strptime(Date,'%m/%d/%Y %H:%M:%S')::date measured,
       DepthToWater_ftbls::double depth_ft,
       round(land_ft_ngvd29-depth_ft,2) elevation_ft_ngvd29
from raw.WellWaterLevelData join location on identifier(SiteID)=site_id
where DepthToWater_ftbls is not null;
