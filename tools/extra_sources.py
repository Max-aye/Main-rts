"""Restrict a public Overture Parquet partition to the city via HTTP ranges."""
from pathlib import Path
import pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow as pa
import io, requests, sys, os, time
from overturemaps.core import _get_files_from_stac,BBox
date='2026-12-16.0'
bounds=(136.815,50.419,137.23,50.715)
class Object(io.RawIOBase):
 def __init__(self,url):
  self.url=url; self.pos=0; self.session=requests.Session()
  r=self.session.head(url,timeout=60);r.raise_for_status()
  self.size=int(r.headers['content-length']);print('bytes',self.size,flush=True)
 def tell(self): return self.pos
 def readable(self):return True
 def seekable(self):return True
 def seek(self,offset,whence=0):
  if whence==0:self.pos=offset
  elif whence==1:self.pos+=offset
  else:self.pos=self.size+offset
  return self.pos
 def read(self,n=-1):
  if n==0 or self.pos>=self.size:return b''
  start=self.pos;end=self.size-1 if n<0 else min(self.pos+n,self.size)-1
  for i in range(3):
   r=self.session.get(self.url,headers={'Range':f'bytes={start}-{end}'},timeout=120,stream=True)
   if r.status_code==206 and len(r.content)==end-start+1:
    self.pos=end+1
    return r.content
   r.close()
   print(r.status_code, r.headers.get('content-range'),start,end,flush=True)
   time.sleep(2**i)
  raise IOError('Range unavailable')
def extract(ty):
 saved=[]
 for path in _get_files_from_stac('',ty,BBox(*bounds),date):
  bucket,filename=path.split('/',1)
  obj=Object('https://'+bucket+'.s3.us-west-2.amazonaws.com/'+filename)
  fh=pq.ParquetFile(obj,pre_buffer=False)
  print(fh.schema_arrow.names)
  keys=[fh.schema.column(i).path for i in range(len(fh.schema))]
  west,south,east,north=bounds
  for i in range(fh.num_row_groups):
   rg=fh.metadata.row_group(i)
   def st(k):return rg.column(keys.index('bbox.'+k)).statistics
   if st('xmax').max<west or st('xmin').min>east or st('ymax').max<south or st('ymin').min>north:continue
   start=rg.column(0).dictionary_page_offset or rg.column(0).data_page_offset
   last=rg.column(rg.num_columns-1);end=(last.dictionary_page_offset or last.data_page_offset)+last.total_compressed_size
   print('Reading',i,(end-start)//1024,'k',flush=True)
   class Partial(io.RawIOBase):
    def readable(self):return True
    def seekable(self):return True
    def seek(self,*args):return obj.seek(*args)
    def tell(self):return obj.tell()
    def read(self,n):
     p=obj.tell()
     if start<=p and p+n<=end:obj.seek(n,1);return block[p-start:p-start+n]
     return obj.read(n)
   obj.seek(start);block=obj.read(end-start)
   subset=pq.ParquetFile(Partial(),metadata=fh.metadata).read_row_group(i,use_threads=False)
   subset=subset.filter((pc.field('bbox','xmin')<east)&(pc.field('bbox','ymin')<north)&(pc.field('bbox','xmax')>west)&(pc.field('bbox','ymax')>south))
   print('local',len(subset),flush=True);saved.append(subset)
 if saved:pq.write_table(pa.concat_tables(saved),'raw/'+ty+'.parquet')
if __name__=='__main__':extract(sys.argv[1])
