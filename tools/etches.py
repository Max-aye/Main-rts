"""Original metal engravings for a modeled city monument. No source artwork."""
from math import sin, cos, pi, atan2
from PIL import Image,ImageDraw
import numpy as np
import random

scale=5
atlas=Image.new('L',(512,512),color=27)
rng=random.Random(38491)
ink=18
silver=215

def draw(k):
    W,H=(500,119) if k<3 else (304,119)
    im=Image.new('L',(W*scale,H*scale),color=ink)
    c=ImageDraw.Draw(im)
    def poly(pts,tone):
        c.polygon([(round(x*scale),round(z*scale)) for x,z in pts],int(tone))
    def path(pts,tone,w):
        c.line([(round(x*scale),round(z*scale)) for x,z in pts],int(tone),width=max(1,round(w*scale)))
    def rect(x,y,w,h,tone):
        poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],tone)
    def disk(x,y,r,tone):
        c.ellipse(((x-r)*scale,(y-r)*scale,(x+r)*scale,(y+r)*scale),int(tone))
    def gear(x,y,r,gap=20):
        disk(x,y,r+3,ink)
        for i in range(gap):
            q=i*2*pi/gap
            poly([(x+r*rr*cos(q+a/gap),y+r*rr*sin(q+a/gap)) for rr,a in [(.92,-1.69),(1.092,-1.36),(1.092,1.36),(.92,1.69)]],silver)
        disk(x,y,r,silver)
        disk(x,y,r*.927,ink)
        disk(x,y,r*.814,silver)
        disk(x,y,r*.734,ink)
        for i in range(7):
            q=i*2*pi/7
            path([(x,y),(x+r*.817*cos(q),y+r*.817*sin(q))],silver,r*.126)
        disk(x,y,r*.33,ink)
        disk(x,y,r*.288,silver)
        disk(x,y,r*.24,ink)
    def girder(a,b,w,span):
        x0,y0=a
        x1,y1=b
        t=atan2(y1-y0,x1-x0)
        u,v=w*sin(t),-w*cos(t)
        def p(f,h):
            return x0+(x1-x0)*f+u*h,y0+(y1-y0)*f+v*h
        poly([p(0,-1),p(1,-1),p(1,1),p(0,1)],ink)
        for f in [-1,1]:path([p(0,f),p(1,f)],silver,w*.201)
        for i in range(span):
            path([p(i/span,-1),p((i+.5)/span,1),p((i+1)/span,-1)],silver,w*.174)
    def mill(x,y,w,stack):
        for i in range(stack):
            t=x+i*w*.161
            h=y-25-37*rng.random()
            rect(t,h,7,y-h,silver)
            rect(t+2,h+.1,4.2,y-h,ink)
            for d in range(3):rect(t-1,h+3+d*5,9,1.25,ink)
        for j in range(5):
            u=x+j*w*.2
            poly([(u,y),(u+17,y-14),(u+18,y),(u+w*.2,y),(u+w*.2,y+26),(u,y+26)],silver)
            poly([(u,y),(u+16,y-12),(u+16,y)],ink)
        rect(x,y+3,w,2,ink)
        for i in range(int(w/8)):
            rect(x+i*8,y+7,6,9,ink)
            rect(x+i*8,y+17,6,8,ink)
    def arm(x,y,flip=1,s=.79):
        # Angular, anonymous profile cut in two tones, part of the bas-relief.
        def motif(points,tone):
            poly([(x+flip*u*s,y+v*s) for u,v in points],tone)
        motif([(-68,93),(-57,68),(-27,49),(-17,16),(-20,-14),(3,-29),(26,-18),(33,5),(21,6),(23,19),(30,28),(22,29),(19,46),(11,50),(20,63),(47,75),(59,116),(-78,131)],ink)
        motif([(-17,-18),(9,-28),(26,-12),(26,-8),(-17,4),(-26,-6)],220)
        motif([(-25,-1),(27,-14),(36,-7),(12,-4),(-25,7)],142)
        motif([(-15,8),(3,3),(22,1),(17,6),(20,16),(15,12),(7,13),(10,22),(2,25),(11,34),(14,31),(20,38),(11,45),(0,42),(-7,31),(-12,10)],224)
        motif([(11,15),(18,15),(21,21),(27,27),(17,27),(16,21),(11,21)],218)
        motif([(-13,10),(0,6),(8,12),(-3,10),(-11,21),(-5,25),(-9,33),(-17,27)],25)
        motif([(-9,31),(4,43),(7,60),(-2,58),(-13,47)],151)
        motif([(-17,46),(3,65),(12,114),(-4,88),(-7,68),(-22,56)],182)
        motif([(11,48),(10,72),(17,63),(14,79),(19,90),(21,61)],203)
        motif([(-22,55),(-38,72),(-35,87),(-13,103),(-22,96),(-8,97),(-20,75),(-23,66),(-13,73)],94)
        motif([(-20,57),(-44,66),(-58,88),(-48,84),(-43,96),(-40,73)],228)
        motif([(-34,66),(-27,69),(-28,80),(-10,96),(-25,89),(-32,79)],220)
        motif([(26,69),(44,75),(48,98),(41,86),(36,91)],166)
        for i in range(12):
            t=i*1.5
            motif([(-29-t,70),(-29-t,79),(-23-t,88)],35)
    def ship(x,y):
        for j in range(4):
            path([(x-7,y+6*j),(x+182-24*j,y+6*j)],104,1)
        poly([(x,y-29),(x+52,y-24),(x+89,y-24),(x+148,y-33),(x+133,y),(x+15,y)],230)
        poly([(x+9,y-25),(x+85,y-19),(x+144,y-29),(x+120,y-23),(x+102,y-7),(x+14,y-3)],24)
        rect(x+32,y-53,71,26,ink)
        for j in range(2):
            rect(x+23,y-52+j*13,91,3,226)
            rect(x+32,y-48+j*13,60,8,184)
            for i in range(7):rect(x+34+i*8,y-48+j*13,6,5,ink)
        path([(x+74,y-86),(x+74,y-52)],silver,3)
        path([(x+14,y-31),(x+74,y-78),(x+128,y-34)],silver,1.1)
        for j in range(9):disk(x+22+j*11,y-16,2,224)
    for j in range(170):
        x=rng.random()*W
        y=rng.random()*H
        path([(x,y),(x+rng.random()*80,y+rng.uniform(-7,4))],rng.choice([22,59,68,108,159]),rng.random()*.83+.37)
    if k==0:
        disk(96,18,44,226)
        girder((146,-16),(221,140),9,7)
        girder((229,-18),(350,133),9,6)
        gear(414,24,51)
        mill(161,84,180,4)
        arm(86,29,1,1.087)
        arm(30,57,1,.764)
        girder((335,135),(505,41),6,9)
        gear(350,95,24)
        arm(434,58,-1,.951)
    elif k==1:
        mill(18,70,158,4)
        gear(94,8,58,27)
        arm(145,48,-1,.942)
        arm(51,66,1,.731)
        girder((166,-6),(264,116),8,6)
        disk(272,41,33,210)
        ship(218,109)
        for j in range(2):
            u=313+j*62
            girder((u,85),(u+12,23),4,5)
            girder((u-53,2),(u+38,38),4,6)
            path([(u-53,2),(u-53,27)],silver,1.5)
        arm(425,35,-1,1.094)
        gear(493,71,36)
    elif k==2:
        for i in range(3):
            mill(142*i,89,145,3)
            girder((151*i,-10),(148*i+103,126),4,7)
        gear(91,44,38)
        gear(409,89,51)
        ship(177,111)
    elif k==3:
        gear(233,32,59)
        mill(121,89,126,3)
        arm(92,33,1,1.066)
        girder((115,-13),(168,131),5,7)
    for j in range(2400):
        x=rng.random()*W
        y=rng.random()*H
        path([(x,y),(x+rng.random()*9-2,y+rng.uniform(-3,2))],rng.choice([26,44,173]),rng.uniform(.116,.402))
    out=im.resize((W,H),Image.Resampling.LANCZOS)
    atlas.paste(out,(6,k*128+4))
for k in range(4):draw(k)
a=np.asarray(atlas,dtype=np.float32)/255
v,u=np.gradient(a)
out=np.dstack((a,np.clip(.5-u,.04,.96),np.clip(.5+v,.04,.96)))
Image.fromarray(np.uint8(255*out+.49)).save('public/art/tiles/81.webp',quality=93,method=6)
