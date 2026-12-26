from mesh import *
PALETTE.update({'floor':(36,52,51),'rail':(18,31,31),'panel':(62,82,78),'inset':(12,22,25),'amber':(246,165,65),'mint':(130,226,188),'white':(223,231,214),'sand':(177,147,110),'ash':(100,113,118),'slate':(44,71,75),'black':(8,16,16),'lime':(198,239,96),'red':(229,87,68)})
things=[]
def solid(a,b,mat):
 i=len(things)+12;things.append(box("solid"+str(i),i,a,b,mat))
def ent(name,pos,angles=(0,0,0),**props):
 i=len(things)+12;things.append(entity('ent'+str(i),i,dict(classname=name,**props),pos,angles))
def text(s,x,y,z,sz,mat='white',name='',angle=(0,0,90)):
 ent('point_worldtext',(x,y,z),angle,message=s,color=(*PALETTE[mat],255),enabled=1,targetname=name,font_name='Arial Black',font_size=90,world_units_per_px=sz/90,justify_horizontal=1,justify_vertical=1,reorient_mode=1,fullbright=1)
def build():
 path=Path('source')
 solid((-720,-384,-24),(720,830,0),'floor')
 solid((-720,-384,318),(720,830,332),'rail')
 solid((-720,-384,0),(720,-366,318),'slate')
 solid((-720,810,0),(720,830,318),'inset')
 for s in [-1,1]:
    x=s*706
    solid((x-12,-366,0),(x+12,810,318),'rail')
    for y in range(-320,810,160):
        solid((x-18,y,0),(x+18,y+10,318),'panel')
        solid((x-19,y+1,34),(x+19,y+7,199),'mint')
    for h in [52,164]:solid((x-16,-366,h),(x+16,810,h+5),'amber')
    for y,mark in [(-256,'01'),(120,'02'),(480,'03')]:text(mark,s*679,y,119,54,'white','',(0,-90*s,90))
    solid((s*587-10,-340,.1),(s*587+10,780,.4),'mint')
 for i in range(-6,7):
    x=i*96
    solid((x-.75,-366,0),(x+.75,800,.17),'rail')
    if i%2==0:
        solid((x-18,-360,309),(x+18,805,318),'black')
        solid((x-6,-360,307),(x+6,805,310),'white')
 for y in range(-300,810,100):
    solid((-685,y,0),(685,y+1,.22),'rail')
    for s in [-1,1]:solid((s*476-26,y,.1),(s*476+26,y+6,.37),'amber')
 for kk,x in enumerate([-426,0,426]):
    c=['sand','slate','ash'][kk];accent=['amber','lime','mint'][kk]
    solid((x-209,790,0),(x+209,810,208),'black')
    solid((x-202,774,12),(x+202,789,196),c)
    solid((x-202,771,190),(x+202,777,196),accent)
    solid((x-202,769,12),(x+202,774,35),'inset')
    text(['01    /    SAND','02    /    SHADE','03    /    STEEL'][kk],x,767,24,13,accent)
    for i in range(4):
        xx=x+(i-1.5)*96;z=[82,131,97,65][(i+kk)%4];idx=1+kk*4+i
        solid((xx-23,763,z-29),(xx+23,774,z+25),'inset')
        solid((xx-20,759,z-25),(xx+20,765,z+22),'panel')
        solid((xx-16,756,z-16),(xx+16,760,z+16),'white')
        solid((xx-13,753,z-13),(xx+13,757,z+13),'inset')
        solid((xx-6,750,z-6),(xx+6,754,z+6),accent)
        text('%02d'%idx,xx,748,z-22,8,'white')
        text(' ',xx,744,z+37,20,'lime','pulse'+str(idx))
 for x in [-640,640]:solid((x-8,770,0),(x+8,785,294),'mint')
 solid((-630,778,217),(630,795,291),'rail')
 text("V S E M    /    S E T U P",0,774,261,42,'white')
 text("C R O S S H A I R        +        V I E W M O D E L        +        R A D A R",0,774,225,13,'mint')
 for x in [-515,515]:
    for i in range(3):solid((x+19*i-19,770,241),(x+19*i-8,780,271),'lime')
 solid((-645,170,0),(645,179,19),'rail')
 solid((-645,166,15),(645,175,19),'amber')
 for x in [-620,-300,300,620]:
    solid((x-20,145,0),(x+20,180,62),'panel')
    solid((x-21,144,60),(x+21,181,66),'mint')
 for x in [-180,0,180]:solid((x-40,-102,0),(x+40,-99,.23),'white')
 for name,y in [('info_player_terrorist',-60),('info_player_counterterrorist',-186)]:
    for x in [0,-90,90,-180,180]:
        ent(name,(x,y,5),(0,90,0),enabled=1,priority=0 if not x else 2)
 ent('point_script',(0,-302,120),targetname='setup_script',cs_script='scripts/vsem_setup.vjs')
 ent('custom_hud_layout',(0,-302,131),targetname='setup_ui',layout='panorama/layout/custom_game/vsem_setup.vxml',observable='')
 ent('light_environment',(0,0,261),(55,80,0),brightness=3.0,color='255 248 227',skycolor='215 230 243',skybrightness=1.2)
 source=Path('source/maps/vsem_setup.vmap').read_text('utf-8-sig')
 at=source.index('"children" "element_array"',source.index('"world" "CMapWorld"'))
 start=source.index('[',at);depth=1;end=start+1
 while depth:depth+=(source[end]=='[')-(source[end]==']');end+=1
 source=source[:start]+'[\n'+',\n'.join(things)+'\n]'+source[end:]
 (path/'maps').mkdir(exist_ok=True,parents=True);(path/'maps/vsem_setup.vmap').write_text(source,'utf8')
 materials(path)
 print(len(things),'entities and brushes')
if __name__=='__main__':build()
