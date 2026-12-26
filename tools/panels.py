from pathlib import Path
def tag(id,s,cl="Btn"):
 return '<Button class="'+cl+'" id="'+id+'"><Label text="'+s+'"/></Button>'
def row(s,style='Row'):return '<Panel class="'+style+'">'+s+'</Panel>\n'
def lab(s,cl='Note'):return '<Label class="'+cl+'" text="'+s+'"/>'
def var(s):return '{s:'+s+'}'
def choices(ids,fields,cls='Btn'):return ''.join(tag(i,n,cls)for i,n in zip(ids,fields))
body='<root><styles><include src="file://{resources}/styles/custom_game/vsem_setup.css"/></styles><Panel class="Root">\n'
body+='<Panel class="Bar Hidden" id="Bar" hittest="false">'+lab(var('line'),'BarTop')+lab(var('sub'),'BarSub')+'</Panel>\n'
body+='<Panel class="Menu Hidden" id="Menu">\n'
body+=row(lab("VSEM  /  PRAC","Brand")+lab("SETUP","Title")+tag('Lang',var('lang'),'Lang')+tag('Close','×','Close'),'Head')
body+=row(tag("A","A","Profile")+tag("B","B","Profile")+lab(var('slot'),'Status')+tag("Copy",var('copy'),'Copy'))
body+=row(choices(['Cross','Hands','Radar'],[var('t'+str(i))for i in range(3)],'Tab'))
body+=row(choices(['P1','P2','P3'],[var('p'+str(i))for i in range(3)],'Preset'))
for i in range(6):body+='<Panel id="R'+str(i)+'" class="Control">'+lab(var('n'+str(i)),'Field')+tag('L'+str(i),'−','Step')+lab(var('v'+str(i)),'Value')+tag('H'+str(i),'+','Step')+'</Panel>\n'
body+=row(lab(var('gun'),'Gear')+choices(['AK','M4','USP'],['AK-47','M4A1-S','USP-S'],'Gun'))
body+=row(lab(var('result'),'Result'))
body+=row(tag("Run",var("run"),"Run")+tag("Test",var("free"),"Free"))
body+=lab(var("notice"),"Note")+'</Panel></Panel></root>'
Path('source/panorama/layout/custom_game/vsem_setup.xml').write_text(body,'utf8')
