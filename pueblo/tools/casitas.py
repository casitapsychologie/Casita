"""Prepara las casitas (ventanas apagadas + capa de luz) y los stickers por piezas."""
from PIL import Image, ImageFilter
import numpy as np, glob, json, os
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')); OUT=R+'/pueblo/art/'
W={
'ango':[(222,526,242,558),(146,502,203,532),(152,391,193,454),(152,294,193,356),(152,190,195,250)],
'soi':[(143,503,210,622),(81,343,121,426),(226,342,267,426),(81,226,121,305),(226,222,267,304),(131,94,216,178)],
'valo':[(327,418,347,452),(242,388,309,420),(95,412,146,498),(402,412,453,498),(95,272,146,358),(402,270,453,357),(247,110,284,171)],
'fray':[(185,378,203,408),(99,353,162,387),(271,360,306,432),(389,360,429,432),(111,241,149,310),(271,241,306,310),(389,240,429,312),(104,124,157,176),(390,141,428,179)],
'nor':[(118,434,168,502),(275,372,331,476),(576,354,631,466),(75,358,123,410),(156,356,204,408),(112,191,151,246),(282,248,336,318),(434,244,484,307),(559,238,613,307)],
'lie':[(252,358,271,388),(380,358,399,388),(301,328,351,363),(50,298,105,395),(144,298,201,395),(471,298,527,395),(305,228,346,286),(121,147,169,230),(477,147,527,230)]}
meta={}
for n,boxes in W.items():
    im=Image.open(f'{R}/images/casitas/{n}.webp').convert('RGBA'); a=np.asarray(im).astype(float)
    r,g,b=a[...,0],a[...,1],a[...,2]
    warm=np.clip((r-b-55)/35,0,1)*np.clip((g-95)/40,0,1)
    if n in('nor','fray'): warm=np.clip((r-b-85)/25,0,1)*np.clip((g-95)/40,0,1)
    m=np.zeros(r.shape)
    for x0,y0,x1,y1 in boxes: m[y0:y1,x0:x1]=1
    inner=np.zeros(r.shape)
    for x0,y0,x1,y1 in boxes: inner[y0+9:y1-5,x0+7:x1-7]=1
    soft=np.clip((r-b-25)/25,0,1)*np.clip((g-120)/30,0,1)*inner if n=='nor' else 0
    m=m*np.maximum(warm,soft)
    m=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8)))/255.
    L=(.3*r+.59*g+.11*b); L=np.clip((L-90)/140,0,1)
    dark=np.stack([88+62*L,108+66*L,142+58*L],-1)
    off=a.copy(); off[...,:3]=a[...,:3]*(1-m[...,None])+dark*m[...,None]
    Image.fromarray(off.astype('uint8')).save(OUT+n+'.webp',quality=88,method=6)
    lit=a.copy(); lit[...,0]=np.clip(r*1.08+10,0,255); lit[...,1]=np.clip(g*1.06+6,0,255); lit[...,3]=m*a[...,3]
    Image.fromarray(lit.astype('uint8')).save(OUT+n+'-luz.webp',quality=88,method=6)
    meta[n]={'w':im.width,'h':im.height,'win':boxes}
json.dump(meta,open('/tmp/casitas.json','w')); print(json.dumps(meta,separators=(',',':')))
st=lambda n:np.asarray(Image.open(glob.glob(f'{R}/jao41phtybpsuvbpa6jq/assets/{n}-*.webp')[0]).convert('RGBA')).copy()
def save(arr,box,name):
    Image.fromarray(arr).crop(box).save(OUT+name+'.webp',quality=88,method=6)
c=st('crecer'); red=(c[...,0].astype(int)-c[...,1]>35); yy,xx=np.mgrid[:440,:440]
def part(mask,name):
    q=c.copy(); q[...,3]=np.where(mask,q[...,3],0); save(q,(80,0,364,440),name)
heart=red&(yy<118)
part(yy>=261,'pl-maceta'); part((yy<263)&(yy>=100)&(xx>=214)&(xx<=230)&~heart,'pl-tallo')
part((xx<222)&(yy>=157)&(yy<250)&(xx<=213),'pl-h1'); part((xx>=231)&(yy>=132)&(yy<224)&~((yy<143)&(xx<258)),'pl-h2')
part((xx<=213)&(xx>130)&(yy<157)&(yy>70)&~heart,'pl-h3'); part((xx>=231)&(xx<315)&((yy<132)|((yy<143)&(xx<258)))&~heart,'pl-h4'); part(heart,'pl-flor')
k=st('regadera'); kill=(yy>322)|((xx<112)&(yy>155))|((xx<150)&(yy>300)); k[...,3]=np.where(kill,0,k[...,3]); save(k,(22,58,436,324),'regadera')
m=st('mariposa'); q=m.copy(); q[...,3]=np.where((xx<207)&(xx<140+(yy-80)*72/135)|(xx<207)&(yy>=205),q[...,3],0); save(q,(0,56,220,384),'mar-ala')
q=m.copy(); q[...,3]=np.where((xx>=206)&(xx<=234)&(yy>90),q[...,3],0); save(q,(196,56,244,384),'mar-cuerpo')
