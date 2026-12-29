// Production server. Only regular files in the static build are available.
import {createServer} from 'node:http'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {extname} from 'node:path'
import {gzipSync} from 'node:zlib'
const root=new URL('../dist/',import.meta.url)
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2','.bin':'application/octet-stream'}
let assets=new Map(),loaded=0
function reload(){
  const stamp=statSync(new URL('index.html',root),{throwIfNoEntry:false})?.mtimeMs
  if(!stamp||stamp===loaded)return
  const files=new Map()
  try{read('',files)}catch{return}
  if(!files.has('/index.html'))return
  loaded=stamp
  assets=files
}
function read(prefix,files){
 for(const entry of readdirSync(new URL(prefix,root),{withFileTypes:true})){
   const key=prefix+entry.name
   if(entry.isDirectory())read(key+'/',files)
   if(!entry.isFile()||entry.name.startsWith('.'))continue
   const ext=extname(key)
   const file=readFileSync(new URL(key,root))
   const gz=['.js','.css','.txt','.svg','.html'].includes(ext)?gzipSync(file,{level:9}):null
   files.set('/'+key,{file,gz,type:types[ext]||'application/octet-stream'})
 }
}
reload()
if(!assets.has('/index.html'))throw Error('Missing production files. Run npm run build first.')
const port=Number(process.env.PORT||3000)
const host=process.env.HOST||'0.0.0.0'
const server=createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end()}
 if(url==='/'||url==='/index.html')reload()
 const a=assets.get(url==='/'?'/index.html':url)
 if(!a){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('File not found')}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
 res.setHeader('Content-Type',a.type)
 res.setHeader('Cache-Control',url.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache')
 const gzip=a.gz&&/\bgzip\b/i.test(req.headers['accept-encoding']||'')
 if(a.gz)res.setHeader('Vary','Accept-Encoding')
 if(gzip)res.setHeader('Content-Encoding','gzip')
 const data=gzip?a.gz:a.file
 res.setHeader('Content-Length',data.length)
 res.end(req.method==='HEAD'?undefined:data)
})
server.listen(port,host,()=>console.log('Amur — http://'+host+':'+port))
