# Draws img/frames for css/frames.css: python3 make-frames.py <folder that holds img/frames> (needs numpy and Pillow).
import math, random, sys
import numpy as np
from PIL import Image
out=sys.argv[1]+'/img/frames/'
def rrect(t,ins=0,r=28):   # point + outward normal on the rounded square at t in 0..1
    s=100-2*ins; r=max(r-ins,1); L=s-2*r; arc=math.pi*r/2; P=4*(L+arc); d=(t%1)*P
    for k in range(4):
        if d<L: x,y,nx,ny=r+d,0,0,-1; break
        d-=L
        if d<arc:
            a=-math.pi/2+d/r; x,y=r+L+r*math.cos(a),r+r*math.sin(a); nx,ny=math.cos(a),math.sin(a); break
        d-=arc
    x-=s/2; y-=s/2
    for _ in range(k): x,y=-y,x; nx,ny=-ny,nx
    return 50+x,50+y,nx,ny
f=lambda pts:'M'+'L'.join('%.1f %.1f'%p for p in pts)
# --- Lightning: jagged arcs that hug the edge, with forks
def bolts(seed,arcs):
    R=random.Random(seed); main=[];thin=[]
    for a,b in arcs:
        n=int((b-a)*62); pts=[]
        for i in range(n+1):
            t=a+(b-a)*(i+R.uniform(-.3,.3))/n; x,y,nx,ny=rrect(t); taper=min(1,i/3,(n-i)/3)
            o=R.uniform(-4.2,5.2)*(.35+.65*taper); pts.append((x+nx*o,y+ny*o))
            if R.random()<.24 and 1<i<n-1:
                q=[pts[-1]]; dr=R.choice([1,1,-1]); px,py=pts[-1]; g=R.uniform(-.6,.6)
                for _ in range(3):
                    px+=(nx*dr*R.uniform(2,4.5)-ny*g*4+R.uniform(-1.5,1.5)); py+=(ny*dr*R.uniform(2,4.5)+nx*g*4+R.uniform(-1.5,1.5)); q.append((px,py))
                thin.append(f(q))
        main.append(f(pts))
    m=''.join(main);h=''.join(thin)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-18 -18 136 136"><filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6"/></filter>'
     '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><g filter="url(#g)"><path d="'+m+'" stroke="#5b7bff" stroke-width="6.5"/><path d="'+h+'" stroke="#8a5bff" stroke-width="3"/></g>'
     '<path d="'+h+'" stroke="#b9c8ff" stroke-width=".9"/><path d="'+m+'" stroke="#9db4ff" stroke-width="2.6"/><path d="'+m+'" stroke="#fff" stroke-width="1.3"/></g></svg>')
open(out+'bolt-a.svg','w').write(bolts(5,[(.02,.30),(.46,.74)]))
open(out+'bolt-b.svg','w').write(bolts(11,[(.22,.52),(.70,1.03)]))
# --- Liquid gold: the picture's edge is poured over, long drips from the top
def smooth(pts):
    n=len(pts); d='M%.1f %.1f'%pts[0]
    for i in range(n):
        p0,p1,p2,p3=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        d+='C%.1f %.1f %.1f %.1f %.1f %.1f'%(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,*p2)
    return d+'Z'
drips=[(20,17,3.6),(33,8,3),(45,25,3.9),(57,10,3),(69,19,3.4),(80,9,2.8)]
top=[]
for i in range(141):
    x=12+76*i/140; y=6.5+1.2*math.sin(x*.21)
    for c,l,w in drips:
        u=abs(x-c)/w
        if u<1: y=max(y,6.5+l*math.sqrt(1-u*u)**.55)
        elif u<2: y=max(y,6.5+1.6*(2-u)**2)
    if x<20: y=max(y,6.5+14*((20-x)/8)**2*.75)
    if x>80: y=max(y,6.5+14*((x-80)/8)**2*.75)
    top.append((x,y))
rest=[(93,27),(95.2,40),(94,53),(95.4,66),(93.4,77),(88,87),(78,92.5),(66,93.4),(54,91.2),(41,93.6),(28,92.6),(16,89.5),(8.5,82),(5.2,71),(6.2,58),(4.7,45),(6,32),(7.5,25)]
path='M'+'L'.join('%.1f %.1f'%p for p in top); q=[top[-1]]+rest+[top[0]]
for i in range(len(q)-1):
    p0,p1,p2,p3=q[max(i-1,0)],q[i],q[i+1],q[min(i+2,len(q)-1)]
    path+='C%.1f %.1f %.1f %.1f %.1f %.1f'%(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,*p2)
path+='Z'
open(out+'gold-mask.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="'+path+'"/></svg>')
hl=''.join('<ellipse cx="%.1f" cy="%.1f" rx=".9" ry="%.1f"/>'%(c-w*.38,6.5+l*.62,max(1.4,l*.2)) for c,l,w in drips)
open(out+'gold-line.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><filter id="b"><feGaussianBlur stdDeviation="1.1"/></filter>'
 '<path d="'+path+'" fill="none" stroke="#3a1c00" stroke-width="2.6" opacity=".6" filter="url(#b)"/><path d="'+path+'" fill="none" stroke="#fff3c4" stroke-width=".9" opacity=".85"/>'
 '<g fill="#fffbe6">'+hl+'</g></svg>')
# --- Frost: ice ferns out of the corners
def frost(seed,corners,scale):
    R=random.Random(seed); seg={.9:[],.55:[],.35:[]}
    def fern(x,y,a,L,lvl):
        w=[.9,.55,.35][lvl]; ex,ey=x+math.cos(a)*L,y+math.sin(a)*L; seg[w].append('M%.1f %.1fL%.1f %.1f'%(x,y,ex,ey))
        if lvl==2: return
        n=max(2,int(L/(3.6 if lvl==0 else 2.7)))
        for i in range(1,n):
            u=i/n; l=L*(.3 if lvl==0 else .42)*(1-u*.8)
            for s in (-1,1): fern(x+math.cos(a)*L*u,y+math.sin(a)*L*u,a+s*math.pi/3,l*R.uniform(.7,1.1),lvl+1)
    for (cx,cy,base) in corners:
        for da,l in ((-.78,40),(-.5,27),(-.2,33),(.12,25),(.42,34),(.76,42)):
            fern(cx,cy,base+da+R.uniform(-.1,.1),l*scale*R.uniform(.85,1.12),0)
    body=''.join('<path d="%s" stroke-width="%s"/>'%(''.join(v),k) for k,v in seg.items())
    grads=''.join('<radialGradient id="r%d" gradientUnits="userSpaceOnUse" cx="%d" cy="%d" r="%d"><stop stop-color="#eaf8ff" stop-opacity=".85"/><stop offset=".5" stop-color="#a9dcff" stop-opacity=".38"/><stop offset="1" stop-color="#8fd0ff" stop-opacity="0"/></radialGradient>'%(i,c[0],c[1],46*scale) for i,c in enumerate(corners))
    fill=''.join('<rect width="100" height="100" fill="url(#r%d)"/>'%i for i in range(len(corners)))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+grads+'<filter id="e"><feGaussianBlur stdDeviation="3"/></filter><rect x="-1" y="-1" width="102" height="102" rx="29" fill="none" stroke="#d9f2ff" stroke-width="7" opacity=".75" filter="url(#e)"/>'+fill+'<g fill="none" stroke="#f4fcff" stroke-linecap="round">'+body+'</g></svg>'
open(out+'frost-a.svg','w').write(frost(3,[(3,97,-math.pi/4),(97,3,math.pi*.75)],1.05))
open(out+'frost-b.svg','w').write(frost(8,[(3,3,math.pi/4),(97,97,-math.pi*.75)],.72))
# --- Smoke: a ring of wisps (alpha only; the colour comes from the css)
N=384
def noise(seed,fr):
    g=np.random.default_rng(seed).random((fr,fr*2),dtype=np.float32); g=np.concatenate([g,g[:,:2]],1)
    return g
def samp(g,u,v):  # u wraps, 0..1
    h,w=g.shape; w-=2; x=u%1*w; y=np.clip(v,0,.999)*(h-1); xi=x.astype(int); yi=y.astype(int); fx=x-xi; fy=y-yi
    fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); yj=np.minimum(yi+1,h-1)
    return (g[yi,xi]*(1-fx)+g[yi,xi+1]*fx)*(1-fy)+(g[yj,xi]*(1-fx)+g[yj,xi+1]*fx)*fy
def fbm(seed,u,v):
    return sum(samp(noise(seed+i,4*2**i),u,v)*.5**(i+1) for i in range(5))
yy,xx=np.mgrid[0:N,0:N].astype(np.float32); xx=(xx/N-.5)*2; yy=(yy/N-.5)*2
r=np.hypot(xx,yy); th=np.arctan2(yy,xx)/(2*math.pi)
for name,seed in (('smoke-a',20),('smoke-b',50)):
    tw=th+r*.55; w=fbm(seed,tw,r); w2=fbm(seed+9,tw+.35*w,r*.9+.3*w)
    ridge=1-np.abs(2*w2-.97)*3.2; body=np.clip((w2-.36)*2.6,0,1)
    ring=np.exp(-((r-.72-.22*(w-.5))/.17)**2)*(r<1); edge=np.clip((1-r)/.18,0,1)
    a=np.clip(ring*edge*(.55*body+.75*np.clip(ridge,0,1)**1.6)*1.25,0,1)
    im=np.zeros((N,N,4),np.uint8); im[...,:3]=255; im[...,3]=(a*255).astype(np.uint8)
    Image.fromarray(im).save(out+name+'.webp',quality=82)
# --- Glitch: slabs of the picture's edge, thrown sideways
def slabs(seed,front):
    R=random.Random(seed); o=''; y=4
    while y<94:
        h=R.choice([2,3,5,8,11]); 
        if R.random()<(.42 if front else .8):
            c=R.choice(['#19f0ff','#ff2d9b'] if front else ['#19f0ff','#19f0ff','#ff2d9b','#ff2d9b','#ffe94a'])
            if front:
                w=R.uniform(18,60); x=R.uniform(-6,100-w+6); o+='<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="%s" opacity="%.2f"/>'%(x,y,w,min(h,4),c,R.uniform(.45,.85))
            else:
                l=R.uniform(3,11); side=c=='#ff2d9b' or (c=='#ffe94a' and R.random()<.5); inset=max(0,(20-y)*.35,(y+h-80)*.35)
                o+='<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="%s"/>'%((60 if side else -l+inset),y,40+l-inset,h,c)
        y+=h+R.choice([0,1,2,4])
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 0 128 100" preserveAspectRatio="none">'+o+'</svg>'
open(out+'glitch-back.svg','w').write(slabs(4,False)); open(out+'glitch-front.svg','w').write(slabs(9,True))
