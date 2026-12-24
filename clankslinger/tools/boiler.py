"""Stand-in Big Boiler, drawn in code. Writes src/boss-art.js: whole frames, one shared palette, the same letters as the clankers.
   Run: python3 tools/boiler.py (needs numpy and Pillow). Real art replaces it by writing the same frames: idle, open, gun0, gun1, hurt, walk0 to walk3, hat."""
import numpy as np, math
from PIL import Image
H=lambda s:[tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in s.split()]
K=(22,13,13)
R=dict(met=H('#241a1a #342626 #503c3c #62494b #896b67 #b98b85'),dark=H('#160d0d #241a1a #342626 #453434 #5a4648 #6e5656'),
 rust=H('#3a1716 #5d2a20 #83402a #a85434 #c96a40 #e08d5c'),bone=H('#3d322c #6a5a4c #8f7d68 #b5a58a #d2c9a0 #ece6c4'),
 red=H('#2c0f14 #48181d #74262f #913540 #a63a42 #c25a55'),pur=H('#1c0e1c #331a30 #4d2747 #67355c #7f4570 #9d6289'),
 blk=H('#120c10 #1c1418 #2a2024 #3a2d32 #4c3c42 #66545a'),gold=H('#4a2c12 #7a4a1a #a8701f #d49a30 #f0c04c #ffe69a'),
 wood=H('#23130f #3a2018 #553022 #70422c #8a5638 #a87048'))
G=H('#0f5a2c #22a04a #34d060 #7cf58c #d8ffd0');O=H('#7a2410 #c9481a #ff8a2a #ffc24a #fff2b0')
class S:
  def __init__(s,w,h):
    s.w,s.h=w,h;s.p=np.zeros((h,w,4),np.uint8);s.Y,s.X=np.mgrid[0:h,0:w].astype(float)
    rs=np.random.RandomState(4);n=rs.rand(h//2+2,w//2+2);s.n=(np.kron(n,np.ones((2,2)))[:h,:w]*.6+rs.rand(h,w)*.4-.5)
  def put(s,m,v,ramp,ol=True,wear=.7):
    if ol:
      d=m.copy();d[1:]|=m[:-1];d[:-1]|=m[1:];d[:,1:]|=m[:,:-1];d[:,:-1]|=m[:,1:]
      s.p[d&~m]=K+(255,)
    i=np.clip(np.round(v*5+s.n*wear),0,5).astype(int);c=np.array(ramp,np.uint8)[i]
    s.p[m,:3]=c[m];s.p[m,3]=255
  def lit(s,nx,ny):
    nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1));return np.clip(.40+nx*.28-ny*.50+nz*.12,0,1)
  def ell(s,cx,cy,rx,ry,r,**k):
    a,b=(s.X-cx)/rx,(s.Y-cy)/ry;s.put(a*a+b*b<=.95,s.lit(a,b),R[r],**k)
  def cap(s,x0,y0,r0,x1,y1,r1,r,**k):
    dx,dy=x1-x0,y1-y0;L=dx*dx+dy*dy+1e-6;t=np.clip(((s.X-x0)*dx+(s.Y-y0)*dy)/L,0,1);rr=r0+(r1-r0)*t
    a,b=(s.X-x0-dx*t)/rr,(s.Y-y0-dy*t)/rr;s.put(a*a+b*b<=1,s.lit(a,b),R[r],**k)
  def inside(s,P):
    m=np.zeros((s.h,s.w),bool);n=len(P)
    for i in range(n):
      (x0,y0),(x1,y1)=P[i],P[(i+1)%n]
      if y0==y1:continue
      m^=((y0>s.Y)!=(y1>s.Y))&(s.X<(x1-x0)*(s.Y-y0)/(y1-y0)+x0)
    return m
  def poly(s,P,r,base=.45,gx=.0,gy=-.3,**k):
    m=s.inside(P);xs=[p[0] for p in P];ys=[p[1] for p in P]
    v=base+gx*((s.X-min(xs))/(max(xs)-min(xs)+1)-.5)+gy*((s.Y-min(ys))/(max(ys)-min(ys)+1)-.5)
    up=m.copy();up[1:]&=~m[:-1]; rt=m.copy();rt[:,:-1]&=~m[:,1:];dn=m.copy();dn[:-1]&=~m[1:]
    v=v+.25*up+.12*rt-.2*dn;s.put(m,np.clip(v,0,1),R[r],**k)
  def dot(s,x,y,c):
    x,y=int(round(x)),int(round(y))
    if 0<=x<s.w and 0<=y<s.h:s.p[y,x]=tuple(c)+(255,)
  def line(s,x0,y0,x1,y1,c,only=False):
    n=int(max(abs(x1-x0),abs(y1-y0)))+1
    for i in range(n+1):
      x,y=x0+(x1-x0)*i/n,y0+(y1-y0)*i/n
      if not only or s.p[int(round(y)),int(round(x)),3]:s.dot(x,y,c)
  def riv(s,x,y,r='met'): s.dot(x,y,R[r][5]);s.dot(x,y+1,R[r][0])
  def glow(s,cx,cy,rx,ry,g):
    d=((s.X-cx)/rx)**2+((s.Y-cy)/ry)**2;s.put(d<=1,np.clip(1-d*.85,0,1)*.99,[g[0],g[0],g[1],g[2],g[3],g[4]],wear=.3)
  def chain(s,x0,y0,x1,y1,sag=6):
    n=int(math.hypot(x1-x0,y1-y0)/3)+2
    for i in range(n+1):
      t=i/n;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t+sag*4*t*(1-t)
      for a,b in((-1,0),(1,0),(0,-1),(0,1),(2,0),(0,2)):s.dot(x+a,y+b,K)
      s.dot(x,y,R['met'][5 if i%2 else 3]);s.dot(x+1,y,R['met'][4 if i%2 else 2])

W_,H_=156,140
def L(): return S(W_,H_)
def far():
  s=L()
  # far arm (fist)
  s.cap(38,62,10,24,84,8,'dark');s.cap(24,84,9,26,102,10,'dark');s.ell(27,109,11,9,'met')
  for i in range(4):s.line(21+i*4,111,21+i*4,116,K);s.dot(22+i*4,109,R['gold'][5]);s.dot(23+i*4,109,R['gold'][3])
  return s.p
def legs(a,b):
  """each leg: (knee kick, foot shift, lift)"""
  s=L();g=136
  for x,k,r,(fx,up) in((56,-1,'dark',a),(88,1,'met',b)):
    X=x+k*2+fx;G=g-up;kx=x+k*7+fx//2
    s.cap(x,108,7,kx,119-up//2,5,r);s.cap(kx,119-up//2,5,X,129-up,4.5,r)
    s.poly([(X-7,G),(X-7,G-7),(X-2,G-10),(X+5,G-9),(X+13,G-5),(X+15,G)],'rust');s.line(X-6,G-2,X+13,G-2,R['rust'][0]);s.ell(X-9,G-6,2.5,2.5,'gold')
  return s.p
def body(mo):
  s=L()
  # belly boiler
  s.ell(71,80,42,38,'met')
  for y,h in((58,5),(104,4)):
    w=math.sqrt(max(0,1-((y-80)/38)**2))*42
    m=(abs(s.Y-y-((s.X-71)/42)**2*-3)<h/2+.6)&(((s.X-71)/43)**2+((s.Y-80)/39)**2<=1);s.put(m,s.lit((s.X-71)/42,(s.Y-y)/9),R['rust'])
    for i in range(-5,6):s.riv(71+i*w/5.6,y+(i/5.6)**2*-3,'rust')
  # red waistcoat flaps
  s.poly([(33,60),(46,49),(53,62),(50,84),(43,108),(33,96),(29,80)],'red',base=.5);s.poly([(98,48),(108,60),(114,80),(108,98),(99,108),(94,84),(91,62)],'red',base=.62)
  for a in((40,58,38,96),(47,62,42,100),(104,60,105,98)):s.line(*a,R['red'][1])
  for y in(68,78,88,98):s.riv(97-(abs(y-78)<12)*0,y,'gold')
  if mo:
    # furnace mouth in the belly
    m=((s.X-74)/20)**2+((s.Y-82)/16)**2;s.put(m<=1,s.lit((s.X-74)/20,(s.Y-82)/16),R['rust'])
    m2=((s.X-74)/16)**2+((s.Y-82)/12)**2;s.put(m2<=1,np.clip(.95-m2*.5-(82-s.Y)*.035,0,1),[O[0],O[0],O[1],O[2],O[3],O[4]],wear=1.2)
    for i in range(-2,3):
      x=74+i*6.4;h=12*math.sqrt(max(0,1-((x-74)/16)**2))
      s.poly([(x-2.6,82-h),(x+2.6,82-h),(x+.4,82-h+8)],'bone',base=.7);s.poly([(x-2.6,83+h),(x+2.6,83+h),(x-.2,83+h-8)],'bone',base=.55)
  else:
    m=((s.X-74)/20)**2+((s.Y-82)/16)**2;s.put(m<=1,s.lit((s.X-74)/20,(s.Y-82)/16),R['rust'])
    m2=((s.X-74)/16)**2+((s.Y-82)/12)**2;s.put(m2<=1,s.lit((s.X-74)/16,(s.Y-82)/12)*.8,R['met'])
    for i in range(-3,4):
      x=74+i*4.6;s.poly([(x-2.3,82),(x+2.3,82),(x,88)],'bone',base=.65);s.poly([(x-2.3+2.3,83),(x+4.6,83),(x+2.3,77)],'bone',base=.5)
    for i in range(-14,15,2):s.dot(74+i,82,O[1+(i%4==0)])
  # bandolier
  for i in range(17):
    t=i/16;x=42+58*t;y=52+ -1*0+ (12*4*t*(1-t))*.35+ (3*t);s.poly([(x-1.4,y-3),(x+1.4,y-3),(x+1.4,y+5),(x-1.4,y+5)],'gold',base=.62)
  # smoke pipes on back
  for x,y in((38,26),(28,34)):s.cap(x,y,4,x+7,58,5,'rust');s.ell(x,y-2,5.5,3,'dark');s.ell(x,y-2,3,1.4,'blk',ol=False)
  return s.p
def gunarm(spin):
  s=L()
  # gatling arm
  s.cap(104,60,11,116,78,9,'rust');s.riv(104,55,'rust');s.riv(110,64,'rust');s.cap(116,78,9,122,88,9,'met')
  for d in(-6,-2,2,6):s.cap(122,90+d+spin,1.9,146,87+d+spin,1.9,'met' if (d//4+spin)%2 else 'dark')
  s.poly([(134,80),(138,80),(138,98),(134,98)],'rust');s.poly([(145,79),(148,79),(148,96),(145,96)],'gold')
  s.ell(121,91,10,11,'rust');s.ell(121,91,5,5.5,'dark');s.riv(121,83,'rust');s.riv(114,91,'rust');s.riv(121,99,'rust')
  return s.p
def restarm():
  s=L()
  s.cap(104,60,11,115,80,9,'rust');s.riv(104,55,'rust');s.riv(110,64,'rust');s.cap(115,80,9,120,92,8,'met')
  for d in(-6,-2,2,6):s.cap(120+d,98,1.9,130+d,122,1.9,'met' if d<5 else 'dark')
  s.poly([(118,110),(134,108),(135,112),(119,114)],'rust');s.poly([(122,121),(139,119),(140,122),(123,124)],'gold')
  s.ell(119,95,10,10,'rust');s.ell(119,95,5,5,'dark');s.riv(119,87,'rust');s.riv(112,95,'rust')
  return s.p
def head(ow=0):
  s=L()
  # head
  s.cap(78,44,8,80,38,8,'dark');s.ell(82,34,13,12,'met');s.poly([(80,38),(97,35),(98,43),(92,49),(82,49)],'bone',base=.6)
  for i in range(5):s.line(83+i*3,42,83+i*3,47,K)
  s.line(82,42,97,41,K)
  s.poly([(84,29),(95,31),(94,37),(86,36)],'blk',base=.1);s.glow(90,33,2.6,2,G);s.line(83,27,96,30,K)
  # moustache, iron
  s.poly([(92,38),(100,37),(108,33),(105,41),(97,43),(88,42),(80,44),(74,40),(82,40)],'rust',base=.55)
  # cigar
  s.cap(97,44,1.8,108,46,1.8,'wood');s.glow(109,46,1.6,1.8,O)
  if ow:s.line(86,30,94,37,G[3]);s.line(86,37,94,30,G[3])
  return s.p
def hat():
  s=L()
  # horns + ten gallon hat
  s.poly([(49,27),(58,22),(74,24),(92,22),(108,20),(120,15),(116,25),(102,30),(82,31),(62,32)],'bone',base=.5)
  s.poly([(62,25),(60,8),(65,2),(74,5),(82,3),(94,0),(99,6),(99,22),(82,26)],'bone',base=.55,gx=.25);s.line(75,5,79,14,R['bone'][1]);s.line(80,14,82,4,R['bone'][2])
  s.poly([(62,19),(80,21),(99,16),(99,22),(82,26),(62,25)],'red',base=.5);s.ell(90,21,3.5,3.5,'gold');s.dot(90,20,G[3]);s.dot(90,21,G[2])
  return s.p
def stack(*P):
  o=Image.new('RGBA',(W_,H_+12))   # headroom for the hat
  for p,x,y in P:
    q=Image.new('RGBA',(W_,H_+12));q.paste(Image.fromarray(p),(x,y+12));o.alpha_composite(q)
  return o
def frame(mo=0,arm=None,la=(0,0),lb=(0,0),dy=0,dx=0,hd=(0,0),ht=(0,0),ow=0,ax=0):
  return stack((far(),dx,dy),(legs(la,lb),0,0),(body(mo),dx,dy),(arm if arm is not None else restarm(),dx+ax,dy),(head(ow),dx+hd[0],dy+hd[1]),(hat(),dx+hd[0]+ht[0],dy+hd[1]+ht[1]))
FR=dict(idle=frame(),idle1=frame(dy=1,hd=(0,1)),open=frame(1,ht=(0,-2)),open1=frame(1,dy=1,ht=(-1,-3)),gun0=frame(arm=gunarm(0)),gun1=frame(arm=gunarm(1),ax=-2,dx=-1),
 hurt=frame(1,dx=-5,dy=-1,hd=(-4,0),ht=(-4,-9),ow=1,la=(4,0),lb=(8,5)),walk0=frame(la=(-5,0),lb=(5,0),dy=2),walk1=frame(la=(0,7),lb=(1,0),dy=-1,hd=(0,1)),walk2=frame(la=(5,0),lb=(-5,0),dy=2),walk3=frame(la=(1,0),lb=(0,7),dy=-1,hd=(0,1)),hat=stack((hat(),0,0)))
if __name__=='__main__':
  import sys,json,re,os
  root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src');CH=re.search(r'CKCH = "(.*)";',open(root+'/sprites.js').read()).group(1)[:-1]
  pal=[];lit=set(map(tuple,G+O));out={}
  for k,im in FR.items():
    s=''
    for c in im.get_flattened_data() if hasattr(im,'get_flattened_data') else im.getdata():
      if not c[3]:s+='.';continue
      if c[:3] not in pal:pal.append(c[:3])
      s+=CH[pal.index(c[:3])]
    out[k]=re.sub(r'\.{3,80}',lambda m:'~'+CH[len(m[0])],s)
  js='/* Big Boiler, stand-in art, written by tools/boiler.py. "~" and a letter is a run of empty pixels. Same letters and flags as CLANKART */\nconst BOILART = '+json.dumps(dict(w=W_,h=H_+12,feet=147,pal=['#%02x%02x%02x'%c for c in pal],fl=''.join('k' if c==K else 'o' if c in set(O) else 'g' if c in lit else '-' for c in pal),px=out),separators=(',',':'))+';\n'
  open(root+'/boss-art.js','w').write(js);print(len(js),'bytes',len(pal),'colours')
  if len(sys.argv)>1:
    n=list(FR);o=Image.new('RGBA',(W_*6,(H_+12)*2),(62,107,128,255))
    for i,k in enumerate(n):o.alpha_composite(FR[k],((i%6)*W_,(i//6)*(H_+12)))
    o.resize((o.width*2,o.height*2),0).save(sys.argv[1])
