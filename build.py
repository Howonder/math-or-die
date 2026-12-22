from pathlib import Path as P
import json,shutil,os
R=P(__file__).resolve().parent;D=R/'src'
r=json.loads((D/'resources.json').read_text());d=r['media']
def js(x):return json.dumps(x,ensure_ascii=False).replace('<','\\u003c')
questions=json.loads((D/'bank.json').read_text())['questions']
extra=R/'community.json'
if (R/'published.json').exists():questions=json.loads((R/'published.json').read_text())['questions']
elif extra.exists():questions+=json.loads(extra.read_text())['questions']
bank=js(dict(questions=questions))
html=(D/'ui').read_text().replace('WAVE',d['wave']).replace('LIBCSS',r['css']).replace('REGULAR',r['regular']).replace('COMIC',r['comic'])
for f in r['lib']:html+='<script>'+f+'</script>'
game=(D/'game.js').read_text()
game=game[:game.index('// The same constructors')]+(D/'questions.js').read_text()+'\n'+game[game.index('function has(k)'):]
html+='<script>const school='+(D/'school.json').read_text()+',assets='+js(d)+',original='+bank+';\n'+(D/'locale.js').read_text()+'\n'+game+'</script>'
for f in r['licenses']:html+='<!--'+f+'-->'
for name in ['Simple','Standard']:
 out=R/'dist'/name;out.mkdir(parents=True,exist_ok=True)
 page=html.replace('<style>','<script>window.simpleEdition='+str(name=='Simple').lower()+'</script><style>',1)
 (R/'dist'/(name+'.html')).write_text(page)
 (out/'MathOrDie.html').write_text(page.replace('<style>','<script src="settings.js"></script><script src="bank.js"></script><style>',1))
 (out/'bank.js').write_text('window.customBank='+bank+';')
 shutil.copy(R/'PLAY.txt',out/'使用说明.txt')
 for f in ['settings.js','MathOrDie.exe']:shutil.copy(D/f,out)
 for f in (D/'Windows').iterdir():shutil.copy(f,out)
 (out/'Launch.c').unlink(missing_ok=True)
 if name=='Simple':(R/'public/index.html').write_text(page.replace('<style>','<script src="config.js"></script><script src="levels.js"></script><style>',1))
