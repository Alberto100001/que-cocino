"""Lector mínimo de .xls (BIFF8) sin programas adicionales."""
import struct
def libro(b):
    assert b[:8]==bytes.fromhex('D0CF11E0A1B11AE1');ss=1<<struct.unpack_from('<H',b,30)[0];sec=lambda i:b[(i+1)*ss:(i+2)*ss]
    nf,ds=struct.unpack_from('<I',b,44)[0],struct.unpack_from('<I',b,48)[0];cut=struct.unpack_from('<I',b,56)[0];mfs=struct.unpack_from('<I',b,60)[0]
    difat=list(struct.unpack_from('<109I',b,76));nx=struct.unpack_from('<I',b,68)[0]
    while nx<0xFFFFFFFA:
        s=struct.unpack(f'<{ss//4}I',sec(nx));difat+=s[:-1];nx=s[-1]
    fat=[x for i in difat if i<0xFFFFFFFA for x in struct.unpack(f'<{ss//4}I',sec(i))]
    def cad(i):
        o=[]
        while i<0xFFFFFFFA and len(o)<len(fat):o.append(sec(i));i=fat[i]
        return b''.join(o)
    d=cad(ds);E={}
    for p in range(0,len(d),128):
        n=struct.unpack_from('<H',d,p+64)[0]
        if n:E[d[p:p+n-2].decode('utf-16le')]=(d[p+66],*struct.unpack_from('<II',d,p+116))
    _,i,t=E.get('Workbook') or E['Book'];assert t>=cut;return cad(i)[:t]
def hojas(b):
    w=libro(b);p=0;R=[]
    while p+4<=len(w):
        t,l=struct.unpack_from('<HH',w,p);R.append((p,t,w[p+4:p+4+l]));p+=4+l
    # textos compartidos (SST) con sus continuaciones
    T=[];i=next((i for i,r in enumerate(R) if r[1]==0xFC),None)
    if i is not None:
        tro=[R[i][2]]
        while R[i+1][1]==0x3C:i+=1;tro.append(R[i][2])
        n=struct.unpack_from('<I',tro[0],4)[0];k,o=0,8
        def lee(m):
            nonlocal k,o
            r=b''
            while m:
                if o>=len(tro[k]):k+=1;o=0
                x=tro[k][o:o+m];r+=x;o+=len(x);m-=len(x)
            return r
        for _ in range(n):
            c,f=struct.unpack('<HB',lee(3));rt=struct.unpack('<H',lee(2))[0] if f&8 else 0;ex=struct.unpack('<I',lee(4))[0] if f&4 else 0;s='';u=f&1
            while c:
                if o>=len(tro[k]):k+=1;u=tro[k][0]&1;o=1
                m=min(c,(len(tro[k])-o)//(2 if u else 1));s+=lee(m*(2 if u else 1)).decode('utf-16le' if u else 'latin1');c-=m
            lee(4*rt+ex);T.append(s)
    def rk(v):
        x=float(struct.unpack('<i',struct.pack('<I',v&0xFFFFFFFC))[0]>>2) if v&2 else struct.unpack('<d',b'\0\0\0\0'+struct.pack('<I',v&0xFFFFFFFC))[0]
        return x/100 if v&1 else x
    B=[(struct.unpack_from('<I',d)[0],d[8:8+d[6]*(2 if d[7]&1 else 1)].decode('utf-16le' if d[7]&1 else 'latin1')) for _,t,d in R if t==0x85];o={}
    for ini,nom in B:
        H={}
        j=next(j for j,r in enumerate(R) if r[0]==ini)
        for _,t,d in R[j:]:
            if t==0x0A:break
            if t in(0xFD,0x203,0x27E,6):
                f,c=struct.unpack_from('<HH',d)
                if t==0xFD:H[f,c]=T[struct.unpack_from('<I',d,6)[0]]
                elif t==0x27E:H[f,c]=rk(struct.unpack_from('<I',d,6)[0])
                elif t==0x203 or d[12:14]!=b'\xff\xff':H[f,c]=struct.unpack_from('<d',d,6)[0]
            elif t==0xBD:
                f,c=struct.unpack_from('<HH',d)
                for q in range((len(d)-6)//6):H[f,c+q]=rk(struct.unpack_from('<I',d,6+q*6)[0])
        o[nom]=H
    return o
if __name__=='__main__':
    import sys
    for n,H in hojas(open(sys.argv[1],'rb').read()).items():
        F=max((f for f,_ in H),default=0);C=max((c for _,c in H),default=0);print('== hoja',n,'filas',F,'col',C)
        for f in range(F+1):
            v=[H.get((f,c)) for c in range(C+1)]
            if any(x is not None for x in v):
                a=[x for x in v[:4]]+['...']+v[-3:] if len(v)>9 else v;print(f,a)
