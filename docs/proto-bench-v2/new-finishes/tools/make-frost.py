# Makes the frost pictures (Python 3, numpy, opencv-python, cairocffi, pillow). Writes out/frost/; the shipped webp files are
# these, renamed without "frost-", with rime and shadow at 500x700 and saved at quality 50. Only needed to grow new ice.
# Frost ferns: tips grow at the same time and stop at ice that is already there, like window frost.
import numpy as np, math, heapq, random, cairocffi as cairo, cv2
W,H=750,1050; random.seed(21); np.random.seed(21)
occ=np.full((H,W),-1,np.int32)      # which branch owns a pixel
N=4; segs=[]                        # x0,y0,x1,y1,width,bucket
q=[]; bid=0; cnt=0; parent={}
def push(t,x,y,a,cur,lev,left,par,bk=None,br=None):
    global bid,cnt
    bid+=1; cnt+=1; parent[bid]=par
    heapq.heappush(q,(t,cnt,dict(x=x,y=y,a=a,c=cur,l=lev,n=left,id=bid,k=0,age=0,side=random.choice([1,-1]),L=left,bk=bk,br=br or math.radians(random.uniform(38,64)),g=random.choice([1,2,2,3]))))
def rim():
    s=random.random()*2*(W+H)
    if s<W: return s,1,math.pi/2
    s-=W
    if s<H: return W-2,s,math.pi
    s-=H
    if s<W: return s,H-2,-math.pi/2
    return 1,s-W,0
for i in range(210):
    x,y,a=rim(); push(random.random()*50,x,y,a+random.gauss(0,.75),random.gauss(0,.013),0,int(random.triangular(18,120,55)),0)
for i in range(230):                 # late seeds fill the middle
    push(90+random.random()*120,random.uniform(60,W-60),random.uniform(60,H-60),random.uniform(0,6.28),random.gauss(0,.008),0,random.randint(14,60),0)
STEP=[4.2,3.4,2.8]; GAP=[2,2,3]; WID=[2.1,1.3,.8]
while q:
    t,_,b=heapq.heappop(q); l=b['l']; s=STEP[l]
    b['a']+=b['c']+random.gauss(0,.022)
    nx=b['x']+math.cos(b['a'])*s; ny=b['y']+math.sin(b['a'])*s
    if not(1<=nx<W-1 and 1<=ny<H-1): continue
    r=3 if l==0 else 2
    ax,ay=int(nx+math.cos(b['a'])*r),int(ny+math.sin(b['a'])*r)
    win=occ[max(0,ay-r):ay+r+1,max(0,ax-r):ax+r+1]
    ids=set(np.unique(win).tolist())-{-1,b['id'],parent[b['id']]}
    if ids and b['age']>1: continue
    f=max(.35,b['n']/b['L']); bk=b['bk'] if b['bk'] is not None else random.randrange(N)
    segs.append((b['x'],b['y'],nx,ny,WID[l]*(.5+.5*f),bk))
    cv2.line(occ,(int(b['x']),int(b['y'])),(int(nx),int(ny)),b['id'],1)
    b['x'],b['y']=nx,ny; b['n']-=1; b['age']+=1; b['k']+=1
    if l<2 and b['k']>=(b['g'] if l==0 else GAP[l]) and b['n']>3:
        b['k']=0
        for sd in ((1,-1) if l==0 else (b['side'],)):
            if random.random()<.1: continue
            ln=int(((b['L']*.34*f+7) if l==0 else 3+6*f)*random.uniform(.55,1.25))
            nb=(b['id']*2+(sd>0)+b['id']//3)%N if l==0 else b['bk']
            push(t+1,nx,ny,b['a']+sd*(b['br']+random.gauss(0,.09)),-sd*random.uniform(0,.03) if l==0 else 0,l+1,ln,b['id'],nb,b['br'])
        b['side']*=-1
    if b['n']>0: heapq.heappush(q,(t+1/(1-.25*l),b['id']+10**7,b))
print(len(segs),'segments')
def draw(sel,wmul=1):
    sf=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(sf); c.set_line_cap(cairo.LINE_CAP_ROUND)
    for x0,y0,x1,y1,w,b in segs:
        if sel is None or b==sel:
            c.set_line_width(w*wmul); c.move_to(x0,y0); c.line_to(x1,y1); c.stroke()
    return np.ndarray((H,sf.get_stride()),np.uint8,buffer=sf.get_data())[:,:W].copy()
from PIL import Image
def save(n,a,c=(255,255,255),q=82):
    im=np.zeros((H,W,4),np.uint8); im[...,:3]=c; im[...,3]=a; Image.fromarray(im).save('out/frost/'+n,quality=q,alpha_quality=q,method=6)
import os; os.makedirs('out/frost',exist_ok=True)
allf=draw(None)
# fine glitter grains go in the same 4 facet groups, so they flash at different tilts
F=[]
for k in range(N):
    ln=draw(k,1.15); pl=cv2.GaussianBlur(cv2.morphologyEx(ln,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),(0,0),1.4)
    F.append(cv2.add(ln,(pl*.62).astype(np.uint8)))
for i in range(5200):
    x,y=random.randrange(W),random.randrange(H); r=random.choice([.6,.7,.9,1.3]); cv2.circle(F[i%N],(int(x*8),int(y*8)),int(r*8),random.randint(120,255),-1,cv2.LINE_AA,3)
for k in range(N): save(f'frost-facet-{k}.webp',F[k])
gl=cv2.GaussianBlur(allf,(0,0),3.2).astype(float); save('frost-ferns.webp',np.clip(allf+gl*.75*(1-allf/255.),0,255).astype(np.uint8),(236,247,255),50)   # glow baked in
# relief: shadow side of the ice, one step down-right
sh=cv2.GaussianBlur(np.roll(np.roll(allf,2,0),2,1),(0,0),1.1); save('frost-shadow.webp',cv2.subtract(sh,(allf*.8).astype(np.uint8)),(6,20,44),70)
# rime: milky haze, cloudy + grainy
n=np.zeros((H,W),np.float32)
for o,(k,a) in enumerate([(5,1),(11,.6),(24,.4),(60,.3)]): n+=a*cv2.resize(np.random.rand(int(k*1.4)+2,k).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
n=(n-n.min())/(n.max()-n.min()); g=np.random.rand(H,W).astype(np.float32)
save('frost-rime.webp',np.clip((n**1.3)*(.62+.38*g)*255,0,255).astype(np.uint8),(226,242,255),60)
cv2.imwrite('/tmp/f.png',np.clip(np.dstack([F[0]*1.+F[3]*.5+20,F[1]*1.+F[3]*.7+20,F[2]*1.+20]),0,255).astype(np.uint8))
