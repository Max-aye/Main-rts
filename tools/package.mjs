import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {extname,resolve,basename} from 'node:path'
const root=new URL('../dist/',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const text=p=>read(p).toString('utf8')
const types={'.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8','.webp':'image/webp','.bin':'application/octet-stream'}
const dataURL=p=>'data:'+types[extname(p)]+';base64,'+read(p).toString('base64')
const index=text('index.html')
const block=/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/
const sheet=/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/
const js=text(index.match(block)[1]),css=text(index.match(sheet)[1])
const embedded=css.replace(/url\((['"]?)([^"')]+\.woff2)\1\)/g,(_,quote,path)=>'url("'+dataURL('assets/'+basename(path))+'")')
const files=[]
for(const path of readdirSync(root,{recursive:true}).map(p=>p.replaceAll('\\','/')).sort()){
 const mime=types[extname(path)]
 if(mime&&!path.startsWith('assets/')&&path!=='icon.svg'){
   files.push([path,mime,read(path).toString('base64')])
 }
}
const bootstrap=`{
const files=globalThis.WALK_FILES=Object.create(null)
const node=document.getElementById('payload')
const records=JSON.parse(node.textContent)
node.remove()
for(const [path,kind,binary] of records)files[path]='data:'+kind+';base64,'+binary
}`
const output=index.replace(block,'').replace(sheet,()=>'<style>'+embedded+'</style>').replace('href="./icon.svg"',()=> 'href="'+dataURL('icon.svg')+'"')
  .replace('</body>',()=>'<script type="application/json" id="payload">'+JSON.stringify(files)+'</script>\n'+
    '<script>'+bootstrap+'</script>\n<script type="module">'+js.replaceAll(/<\/script/gi,'<\\/script')+'</script>\n</body>')
if(/(?:src|href)="\.\//.test(output.slice(0,output.indexOf('id="payload"'))))throw Error('Non-embedded file in index')
const path=resolve(process.argv[2]||'Amur.html')
writeFileSync(path,output)
console.log(path,'·',files.length,'resources ·',(Buffer.byteLength(output)/1048576).toFixed(2),'MiB')
