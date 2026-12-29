"""Smooth DSM into a walkable ground model, retain surrounding hills and land cover."""
from geo import *
from hydrology import settle
from water_mask import encode_banks
from surface import raster
from scipy import ndimage as ndi
import rasterio, rasterio.features
def source(name):
 with rasterio.open('raw/'+name) as f:return f.read(1),f.transform
def sample(name,x,z,order=1):
 a,t=source(name)
 rows=(z-t.f)/t.e-.5
 cols=(x-t.c)/t.a-.5
 return ndi.map_coordinates(a,np.broadcast_arrays(rows,cols),order=order,mode='nearest')
def main():
 x,z=np.arange(W,E+16,16)[None,:],np.arange(N,SOUTH+16,16)[:,None]
 lon,lat=to_geo(x,z)
 dem=np.where(lon>=137,sample('dem',lon,lat),sample('demwest',lon,lat))
 cover=np.load('raw/vegetation.npy')
 # The more detailed OSM polygons define the shoreline. Use current roof
 # footprints and paved areas, not an earlier land-cover classification,
 # to estimate built-up areas for smoothing out the DSM's rooftop returns.
 data=json.loads(gzip.decompress(pathlib.Path('public/data/city.bin').read_bytes()))
 structures=[(S.Polygon(np.asarray(r[5][0]).reshape(-1,2)/10),1) for r in data['buildings']
             if len(r[5][0])>=6 and not r[13]]
 wat=[]
 for key,rings,nm,i,*_ in data['polys']:
  if key not in ('water','plaza','parking'):continue
  p=[np.array(r).reshape(-1,2)/10 for r in rings]
  if len(p[0])<3:continue
  g=S.Polygon(p[0],p[1:])
  if key!='water':structures.append((g,1))
  elif g.area>=250:wat.append((g,2 if nm=='Амур' else 1))
 w=rasterio.features.rasterize(wat,out_shape=dem.shape,transform=rasterio.Affine(16,0,W-8,0,16,N-8),fill=0,dtype='uint8')
 # The optical grid uses pixel centres at a 10 2/3 metre pitch. The DEM
 # remains a grid of 16 metre vertices. Rasterize the river independently.
 surface=rasterio.features.rasterize(wat,out_shape=cover.shape,transform=rasterio.Affine(32/3,0,W,0,32/3,N),fill=0,dtype='uint8')
 cover[surface>0]=255
 roofs=rasterio.features.rasterize(structures,out_shape=dem.shape,transform=rasterio.Affine(16,0,W-8,0,16,N-8),fill=0,dtype='uint8',all_touched=True)
 # Low envelope across ~200m to reject canopy and roofs, with gentle slopes.
 ground=ndi.grey_opening(dem,size=11)
 low=ndi.gaussian_filter(ground,sigma=4)
 built=ndi.gaussian_filter(roofs.astype(np.float32),sigma=9)
 town=np.clip(built*4,0,1)
 elev=(1-town)*ndi.gaussian_filter(.53*ground+.47*dem,sigma=2.2)+town*(.55*low+.45*ndi.gaussian_filter(dem,sigma=8)-1.9)
 # The Amur here is a flat water surface. Smooth the bank specifically along
 # the mapped shore. Away from the bank, use the filtered Copernicus heights.
 dst=ndi.distance_transform_edt(w!=2)*16
 elev=np.maximum(elev,11.5)
 weight=np.clip(dst/110,0,1)
 elev=11.5+(elev-11.5)*weight
 elev=ndi.gaussian_filter(elev,sigma=1.1)
 elev[w==2]=11.5
 elev-=11.5
 elev=settle(data,elev,town,roofs)
 # The DSM averages the bank and the structures along it over 30 m cells.
 # Grade an upper and a lower promenade, with a continuous waterline.
 shore=(3260-.803*x-z)*.78
 influence=np.clip(np.minimum((x-640)/220,(1640-x)/220),0,1)*np.clip((140-shore)/50,0,1)*np.clip((shore+5)/12,0,1)
 terraces=np.interp(shore,[-5,0,12,23,41,86,125],[0,.54,2.4,2.56,8.35,8.6,13])
 elev=elev*(1-influence)+terraces*influence
 elev[w==2]=0
 # A single level plaza forms the apron in front of the amphitheatre.
 along=(x-1021)*.746-(z-2311)*.666
 seaward=(x-1021)*.666+(z-2311)*.746
 level=np.clip(np.minimum((71-np.abs(along))/25,(44-np.abs(seaward))/16),0,1)
 elev=elev*(1-level)+8.61*level
 elev[w==2]=0
 # Municipal squares and major entrances are level platforms.
 for cx,cz,radius in [(-18,50,73),(252,1676,68),(4261,-3216,67),(-1287,-242,48),(-568,428,32),(1185,882,43)]:
  sr,sc=round((cz-N)/16),round((cx-W)/16)
  loc=elev[sr,sc]
  intensity=np.clip((radius+50-np.hypot(x-cx,z-cz))/50,0,1)
  elev=elev*(1-intensity)+loc*intensity
 print('terrain',elev.shape,elev.min(),elev.max(),elev[-N//16,-W//16])
 # Decimetre row deltas followed by one packed byte per vegetation sample.
 q=np.rint(elev*10).astype('<i2')
 delta=np.diff(q,axis=1,prepend=np.zeros((len(q),1),dtype=q.dtype))
 banks=encode_banks(raster,w)
 compress('terrain',delta.tobytes()+cover.tobytes()+banks.tobytes())
if __name__=='__main__':main()
