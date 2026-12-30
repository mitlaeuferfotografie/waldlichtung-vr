import sys,shutil;from PIL import Image;Z=sys.argv[1]
for n,q in(('reh',86),('reh_n',84)):shutil.copy(f'{n}.webp',Z);Image.open(f'{n}.png').resize((1024,1024),Image.LANCZOS).save(f'{Z}/{n}_klein.webp',quality=q,method=5)
shutil.copy('reh.glb',Z)
