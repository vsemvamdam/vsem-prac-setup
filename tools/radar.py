from pathlib import Path
from PIL import Image, ImageDraw
import struct
base=Path("source")
p=base/"panorama/images/overheadmaps";p.mkdir(parents=True,exist_ok=True)
o=base/"resource/overviews";o.mkdir(parents=True,exist_ok=True)
(o/'vsem_setup.txt').write_text('"vsem_setup"\n{\n "material" "overviews/vsem_setup"\n "pos_x" "-1024"\n "pos_y" "1240"\n "scale" "2.0"\n "rotate" "0"\n}\n')
im=Image.new('RGBA',(1024,1024))
d=ImageDraw.Draw(im)
def rect(x,y,w,h,c):
 a=512+x/2;b=620-y/2
 d.rectangle((a-w/4,b-h/4,a+w/4,b+h/4),fill=c)
rect(0,220,1436,1220,'#D1DAD6')
rect(0,220,1380,1170,'#415D60')
for x in range(-600,601,100):rect(x,220,2,1170,'#536B6D')
for y in range(-300,800,100):rect(0,y,1380,2,'#536B6D')
for i,x in enumerate([-426,0,426]):
 c=['#EAA35A','#BAED6E','#74DFBA'][i];rect(x,770,390,36,c)
 for j in range(4):rect(x+(j-1.5)*96,700,38,32,c)
rect(0,170,1290,18,'#E3E8CD')
for x in [-620,-300,300,620]:rect(x,165,45,45,'#f69c38')
for x in [-180,0,180]:rect(x,-100,80,14,'#F3F1E7')
im.save(p/'vsem_setup_radar.png')
raw=b'8BPS'+struct.pack('>H6sHIIHHIIIH',1,b'',4,1024,1024,8,3,0,0,0,0)
(p/'vsem_setup_radar.psd').write_bytes(raw+b''.join(z.tobytes()for z in im.split()))
