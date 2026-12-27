# Writes app.txt: a version number, then a checksum for every file. The Android app reads it to find and check updates.
import hashlib,os,sys,time
d=sys.argv[1]; L=[]
for r,_,fs in os.walk(d):
    for f in sorted(fs):
        p=os.path.relpath(os.path.join(r,f),d)
        if p in('app.txt','sw.js') or p.startswith('fonts/OFL'): continue
        L.append(hashlib.sha256(open(os.path.join(d,p),'rb').read()).hexdigest()+' '+p)
open(os.path.join(d,'app.txt'),'w').write(str(int(sys.argv[2]) if len(sys.argv)>2 else int(time.time()))+'\n'+'\n'.join(sorted(L,key=lambda x:x.split(' ')[1]))+'\n')
