# Scientific interpretation

## Observations

See [INGESTION.md](INGESTION.md) and the [manifest](data/manifest.json) for the [USGS Cape Cod release](https://doi.org/10.5066/F7DN448N), v1.1, April 2025. Sampling campaigns span 1978–2018. Individual analytes have different coverage. The uploaded archives are hash-pinned. Publisher attachment URLs were unresolved at ingestion.

Use primary samples for exploration. Keep field duplicates identifiable and blanks and rinses separate. Preserve original text and reporting limits. A censored value has a null concentration and an upper bound. Missing measurements supply no result. Never replace either with zero.

Keep feet below local land surface distinct from elevation in meters NGVD29. Cesium applies approximate vertical transformations for display. Terrain is modern. Water readings can differ in date from chemistry. Cross sections project observations within a corridor. Check offset, scale and dates before interpreting proximity or profile guides.

## Quick Plume

- Choose one year, analyte and band. Among qualifying groundwater intervals (W, M, C, D), take the highest detection per exact coordinate, latest date for ties. A coordinate peak can differ from the latest result in the inspector. Peaks may mix sampling dates and depths.
- Report nitrate and chloride in µmol/L. Excluding below-limit-only locations can bias predictions high. Colors carry no regulatory meaning.
- Use local planar distances in meters. Inside the eligible convex hull, require three neighbors within the radius (default 500 m), taking up to the nearest 12. Weight each value by distance raised to negative power and divide the weighted sum by total weight. An exact supported match returns its measured value. Default power 2, selectable 1–3.
- Standard and Fine target 280 and 560 cells along the long axis. Render only cells with four supported corners. Split cells into triangles for contours and hover interpolation. Changing resolution resamples the field. Palette, stretch and display smoothing leave predictions unchanged.
- The white edge shows prediction support. It cannot delineate contamination. Gaps and open contours can be legitimate. IDW ignores barriers and flow direction. Bullseyes may reflect weighting. GeoJSON preserves unsmoothed contours and input status.

## Proposed validation

Hold out entire coordinates to prevent leakage across co-located screens. Refit any learned model per fold. Compare predictions on matched supported locations, report unsupported counts and inspect signed errors, MAE and RMSE. Consider spatial blocks for clustered wells. Check against an independent reference before quantitative claims. Current numerical tests check implementation, not field accuracy.
