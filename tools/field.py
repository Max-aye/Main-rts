"""Generate eight supersampled grass stands from curved blade profiles."""
import math
import random
from PIL import Image,ImageDraw

SS=6
atlas=Image.new('RGBA',(512,512))

def draw_patch(key):
    rng=random.Random(508319+19373*key)
    u=rng.uniform
    patch=Image.new('RGBA',(256*SS,128*SS))
    pen=ImageDraw.Draw(patch)
    def shape(points,col):
        pen.polygon([(round(x*SS),round(y*SS)) for x,y in points],fill=tuple(max(0,min(255,round(v))) for v in col))
    def bright(rgb,n):
        return [v*n for v in rgb]
    reed=key>=4
    herbs=[(93,117,43),(119,128,56),(77,105,42),(108,122,49)] if not reed else [(77,106,38),(91,116,39),(122,134,54),(62,101,44)]
    tops=[(163,146,91),(189,167,99),(159,144,72),(141,135,68)]
    # Far stems rise above near ones, with a second layer of fallen leaves.
    for j in range(60):
        x=u(19,237)
        density=1-.291*((x-128)/112)**2
        y=u(100,111)+j*13/60
        height=density*u(.63,1.08)*(1.124-j/123)
        for i in range(11 if reed else 13):
            dry=rng.random()<(0.09 if reed else .196+.061*key)
            slim=rng.random()<(0.231 if reed else .111)
            xx=x+u(-9,9)
            # A bending, arching blade. The final quarter can turn downward.
            lean=u(-1,1)
            h=height*u(63,92)*(1.19 if slim else 1.0)*(.74 if dry else 1.)
            w=u(.66,1.34) if reed else u(.36,1.046)
            spread=lean*u(12,43)*height
            fall=abs(lean)**2*u(.1,.74)
            if slim:spread*=.52;w*=.436;fall*=.131
            def pos(t):
                return (xx+spread*(t**1.71)+h*t*.063,y-h*(t-fall*t**3))
            base=bright(rng.choice(tops if dry else herbs),u(.721,1.213))
            def seg(t):
                a,b=pos(t)
                z=w*(1-.921*t*t)
                return (a-z,b),(a+z,b)
            for s in range(8):
                t=s/8
                a,b=seg(t)
                d,c=seg(t+.125)
                shape([a,b,c,d],bright(base,.434+.837*math.sqrt(t)))
            if slim:
                seed=rng.choice(tops)
                for k in range(9):
                    a,b=pos(.992-.022*k)
                    sign=1 if k%2 else -1
                    width=u(.441,1.13)
                    shape([(a-width,b),(a+width,b),(a+u(1.116,2.526)*sign,b-u(2.51,4.73))],bright(seed,u(.926,1.179)))
    return patch.resize((256,128),Image.Resampling.LANCZOS)
if __name__=='__main__':
    for i in range(8):
        tile=draw_patch(i)
        atlas.paste(tile,(i%2*256,i//2*128))
    atlas.save('public/art/tiles/74.webp',quality=92,method=6)
