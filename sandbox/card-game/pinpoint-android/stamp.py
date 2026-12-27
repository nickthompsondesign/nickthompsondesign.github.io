# Writes app.txt: a version number, then a checksum for every file. The Android app reads it to find and check updates.
import hashlib,os,sys,time
d=sys.argv[1]; L=[]
for r,_,fs in os.walk(d):
    for f in sorted(fs):
        p=os.path.relpath(os.path.join(r,f),d)
        if p in('app.txt','sw.js') or p.startswith('fonts/OFL'): continue
        L.append(hashlib.sha256(open(os.path.join(d,p),'rb').read()).hexdigest()+' '+p)
L=sorted(L,key=lambda x:x.split(' ')[1]); out=os.path.join(d,'app.txt')
old=open(out).read().split('\n') if os.path.exists(out) else []
if len(sys.argv)<3 and [x for x in old[1:] if x]==L: sys.exit()  # nothing changed, so keep the same version
open(out,'w').write(str(int(sys.argv[2]) if len(sys.argv)>2 else int(time.time()))+'\n'+'\n'.join(L)+'\n')
