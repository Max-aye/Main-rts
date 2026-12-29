import {readFileSync,writeFileSync} from 'node:fs'
const parts=[]
for(const name of ['data','polyhaven','ez-tree']){
 parts.push(name.toUpperCase()+'\n\n'+readFileSync('public/licences/'+name+'.txt','utf8').trim())
}
for(const name of ['three','earcut','fflate','lucide','@fontsource-variable/manrope']){
 parts.push(name+'\n\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8').trim())
}
writeFileSync('public/licences/NOTICE.txt',parts.join('\n\n----------------------------------------\n\n')+'\n')
