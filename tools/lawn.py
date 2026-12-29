"""Generate eight natural-scale low swards, each with a different mixture of
broad, fine and senescent blades. No photographs are embedded in this atlas.
"""
from PIL import Image,ImageDraw
from random import Random
from math import sin,pi,cos
from pathlib import Path

S=5
def patch(variant):
 rng=Random(513714+variant*19163)
 r=rng.random
 u=rng.uniform
 green=[(87,111,40),(83,107,48),(113,132,52),(116,135,58),(141,140,75)]
 dead=[(142,121,71),(161,147,94),(153,137,69)]
 dst=Image.new('RGBA',(512*S,64*S))
 pen=ImageDraw.Draw(dst)
 def colour(c,q):return tuple(max(0,min(255,round(a*q)))for a in c)
 def poly(pts,c):pen.polygon([(round(x*S),round(y*S))for x,y in pts],fill=c)
 def blade(x,y,h,width,curve,albedo,lum):
  start=rng.uniform(-.081,.081)*h
  def edge(t,side):
   return x+start*t+curve*t*t+side*width*(.58-.44*t*t),y-h*t+abs(curve)*.17*t**4
  a=0
  for i,t in enumerate((.47,.74,.928,1.)):
   lo=edge(a,-1);hi=edge(a,1)
   q=lum*(.527+.45*t)
   if i==3:poly([lo,hi,edge(1,0)],colour(albedo,q*1.061))
   else:
    poly([lo,hi,edge(t,1),edge(t,-1)],colour(albedo,q))
    if width>1.3:poly([edge(a,0),hi,edge(t,1),edge(t,.1)],colour(albedo,q*1.145))
   a=t
 dry=[.15,.023,.035,.086,.061,.16,.031,.072][variant]
 wet=u(.83,1.02)
 sc=variant*pi*.69
 for band in range(3):
  for j in range(55):
   x=u(8,504);y=51.37+band*.78+u(-1.51,2.621)
   cap=sin((x-8)/496*pi)
   a=.834+.147*sin(x*.047+sc)+.148*sin(x*.107+sc*1.96)+.064*cos(x*.23+sc)
   strength=cap**.22*a*max(.194,.846+.21*sin(x*.121+sc)+.187*sin(x*.287-sc))
   n=round(u(3,8))
   h=u(21,58)*(.99-band*.079)*strength
   bend=u(-.197,.253)+.161*sin(x*.087+sc)
   for i in range(n):
    w=u(.56,1.88)
    height=min(y-3,h*u(.34,1.238))
    hue=rng.choice(dead if r()<dry else green)
    blade(x+u(-2.2,2.2),y,height,w,height*(bend+u(-.419,.443)),hue,u(.666,1.097)*wet)
   if r()<.048 and h>19 and band<3:
    shift=h*bend;c=rng.choice(dead)
    height=min(h*1.271,y-7)
    blade(x,y,height,.549,shift,c,1.03)
    for k in range(7):
     t=k/7;X=x+shift+t*shift*.19;Y=y-height+abs(shift)*.17-t*4.12
     poly([(X,Y),(X+(-1)**k*1.19,Y-1.42),(X-.53,Y-.49)],colour(c,1.223))
 return dst.resize((512,64),Image.Resampling.LANCZOS)
if __name__=='__main__':
 atlas=Image.new('RGBA',(512,512))
 for i in range(8):atlas.paste(patch(i),(0,i*64))
 out=Path('public/art/tiles/85.webp')
 atlas.save(out,quality=91,method=5,exact=True)
 print(out,out.stat().st_size)
