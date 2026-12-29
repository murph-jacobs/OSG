"""Build the display grid from MassGIS SurfGeo24k layer 1 WGS84 GeoJSON."""
import sys
from osgeo import gdal, ogr, osr
gdal.SetConfigOption("GDAL_PAM_ENABLED", "NO")

codes = "sd-c t em ff al sw sm cb bd af".split()
source = ogr.Open(sys.argv[1])
layer = source.GetLayer()
ref = osr.SpatialReference()
ref.ImportFromEPSG(4326)
assert layer.GetSpatialRef().IsSameGeogCS(ref)
grid = gdal.GetDriverByName("MEM").Create("", 2560, 3200, 1, gdal.GDT_Byte)
grid.SetGeoTransform([-70.63, .14/2560, 0, 41.70, 0, -.13/3200])
grid.SetProjection(ref.ExportToWkt())
for i, code in enumerate(codes, 1):
    layer.SetAttributeFilter(f"MAPUNIT = '{code}'")
    assert layer.GetFeatureCount() > 0
    assert gdal.RasterizeLayer(grid, [1], layer, burn_values=[i*20]) == 0
gdal.GetDriverByName("PNG").CreateCopy("public/land/units.png", grid)
