from textures import *
def make(pair):
 i,n=pair
 src=download(base+'HDRIs/extra/Tonemapped%20JPG/'+n+'.jpg',raw/(n+'.jpg'))
 subprocess.run(['convert','-define','jpeg:size=2048x1024',str(src),'-resize','1024x512!','-quality','85',str(target/f'room{i}.webp')],check=True)
if __name__=='__main__':
 rooms=['decor_shop','phone_shop','comfy_cafe','gear_store','lythwood_lounge','hotel_room']
 with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(make,enumerate(rooms)))
 with open('public/licences/polyhaven.txt','a') as f:f.write('\n'.join('https://polyhaven.com/a/'+name for name in rooms)+'\n')
