"""Small bedding plants viewed from the side. All geometry and pigments generated here."""
from math import cos,sin,pi,exp
import random
from PIL import Image,ImageDraw

SS=4
atlas=Image.new('RGBA',(512,512))
groups=[((230,70,43),(242,123,51)),((255,193,35),(255,141,16)),((233,211,191),(241,231,213)),((174,119,200),(213,132,174))]
rng=random.Random(938815)
def tone(col,k):
    return tuple(int(min(255,max(0,a*k))) for a in col)
def patch(index):
    im=Image.new('RGBA',(256*SS,256*SS))
    ctx=ImageDraw.Draw(im)
    def poly(pts,c):
        ctx.polygon([(round(x*SS),round(y*SS)) for x,y in pts],c)
    def line(pts,c,w):
        ctx.line([(round(x*SS),round(y*SS)) for x,y in pts],c,round(w*SS))
    def leaf(x,y,a,l,w,c):
        u,v=cos(a),sin(a)
        def p(f,d):
            return x+u*l*f+v*w*d,y+v*l*f-u*w*d+.074*l*f*f
        poly([p(0,0),p(.21,.57),p(.57,.987),p(.79,.696),p(1,0)],c)
        poly([p(0,0),p(.32,-.78),p(.57,-.984),p(.81,-.617),p(1,0)],tone(c,.748))
        line([p(0,0),p(.469,.03),p(.94,0)],tone(c,1.278),.653)
    def head(x,y,w,r):
        angle=rng.random()*pi
        for h in range(10):
            a=angle+h*.62831853
            radial=w*(.71+.28*rng.random())
            u,v=cos(a)*radial,sin(a)*radial
            f=rng.uniform(.813,1.127)*r
            c=tone(rng.choice(groups[index]),f)
            def p(q,d):
                return x+u*q+v*d,y+(.64*v*q-.56*u*d)-w*.25*q
            poly([p(0,0),p(.556,.324),p(.88,.227),p(1,.052),p(.836,-.314),p(.642,-.31)],c)
            line([p(.19,0),p(.83,.013)],tone(c,.872),w*.077)
        h=w*.199
        ctx.ellipse(((x-h)*SS,(y-h*.8)*SS,(x+h)*SS,(y+h*.78)*SS),tone((226,147,23),r))
        line([(x-h*.473,y-h*.559),(x+h*.689,y-h*.547)],tone((255,212,86),r),.934)
    for i in range(36):
        x=rng.uniform(38,218)
        y=rng.uniform(29,103)+.32*abs(x-128)
        k=.574+.449*(i/36)
        if i>25:y+=rng.uniform(24,73)
        xx=x*.593+128*.407
        line([(xx,249),(x*.4+xx*.6,179),(x,y)],tone((75,102,39),k),rng.uniform(1,3))
        for j in range(13):
            f=rng.uniform(.04,.973)
            dx=x*f+xx*(1-f)
            dy=y*f+247*(1-f)
            a=rng.uniform(-1.283,.266)
            if j%2:a=pi-a
            c=rng.choice([(92,130,44),(87,114,50),(88,120,31),(94,113,36)])
            leaf(dx,dy,a,rng.uniform(19,43),rng.uniform(4.3,9.33),tone(c,k*(.549+.794*f)))
        if rng.random()<.77:head(x,y,rng.uniform(7,15),.53+.583*k)
    atlas.paste(im.resize((256,256),Image.Resampling.LANCZOS),(index%2*256,256-index//2*256))
for k in range(4):patch(k)
atlas.save('public/art/tiles/80.webp',quality=92,method=6)
