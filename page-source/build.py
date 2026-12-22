import re
v=open('v1.html').read()
head=v[:v.index('<style>')]
scene=v[v.index('<svg class="scene"'):v.index('<canvas aria-hidden')]
# recolor the pieces
pawn=re.search(r'<g id="pawn">.*?</g>',scene).group(0)
np=pawn.replace('#1d3fe0','#ff8a6b').replace('#1530b4','#dd6645').replace('#8fa2ff','#ffd8cd')
scene=scene.replace(pawn,np)
scene=re.sub(r'\n  <g id="rack">.*?</g>(?=\n  <g id="i-die">)','',scene,flags=re.S)
for a,b in {'#1d3fe0':'#3282b8','#1530b4':'#0f4c75','#8fa2ff':'#bbe1fa','#d8301f':'#d94f33','#1d0705':'#1b262c','#ffd9e2':'#dcf6ee','#ffb0c4':'#8fe3c8','#e27c98':'#53b698','#472722':'#3a505c','#ffc93c':'#ffc857','#d68f06':'#db9520'}.items(): scene=scene.replace(a,b)
scene=scene.replace('id="c10"','id="c9"').replace('#c10','#c9').replace('letter-spacing="-8" x="-4" ','').replace('y="42" font-size="112"','y="45" font-size="128"').replace('>10<','>9<')
scene=re.sub(r'font-family="[^"]*"','font-family="Fredoka"',scene)
scene=scene.replace('stroke-opacity=".09"','stroke-opacity=".22"')
scene=scene.replace('  <g id="i-mail">','  <g id="i-wrench"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></g>\n  <g id="i-party"><path d="M4 4.500h11a2 2 0 0 1 2 2V11a2 2 0 0 1-2 2H8.500L5 16v-3H4a2 2 0 0 1-2-2V6.500a2 2 0 0 1 2-2Z"/><path d="M20.500 9.500a2 2 0 0 1 1.500 2V16a2 2 0 0 1-2 2h-.500v2.800L16 18h-4.500"/></g>\n  <g id="i-mail">')
body=open('body.html').read()
wip='<svg viewBox="0 0 34 26" aria-hidden="true"><path d="M8 14v10M26 14v10" stroke="#ff8a6b" stroke-width="3.500" stroke-linecap="round"/><rect x="1" y="2" width="32" height="13" rx="4" fill="#ffc857"/><path d="m9 2-5 13h6l5-13ZM20 2l-5 13h6l5-13ZM30.500 2.500 26 15h3a4 4 0 0 0 4-4V6a4 4 0 0 0-2.500-3.500Z" fill="#d94f33"/></svg>'
body=body.replace('[[WIP]]',wip).replace('[[CHEV]]','<svg class="chev" viewBox="0 0 12 20" aria-hidden="true"><path d="m2 2 8 8-8 8"/></svg>')
body=re.sub(r'\[\[([\w]+)\]\]',r'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-\1"/></svg>',body)
body=body.replace('@@SCENE@@',scene.rstrip()+'\n<canvas aria-hidden="true"></canvas>')
R=[(re.search(r'<meta name="claude:search"[^>]*>',head).group(0),'<meta name="claude:search" content="Personal landing page for hixon.me. Launches Scatterly, a detective notebook, a score tracker and homelab tools, with a work-in-progress Party Games section of draggable prompt cards. Blue game table with cards, dice and tiles bent through liquid glass panels and drops that follow the pointer.">'),
(re.search(r'<meta name="description"[^>]*>',head).group(0),'<meta name="description" content="Play Scatterly, a fast party word game, keep score, solve the mystery, and see what is coming next: browser party games with no download and no account. By Jacob Hixon.">'),
('Scatterly, a Clue solver, a Phase 10 score tracker, and the software I run at home.','Party games, word games, game-night helpers and a homelab.'),
('Playing cards, dice and letter tiles on a red table','Playing cards, dice and letter tiles seen through liquid glass on a blue table'),
('"name":"Clue Solver"','"name":"Detective Notebook"'),('"name":"Phase 10 Score Tracker"','"name":"Score Tracker"'),
('content="#d8301f"','content="#0f4c75"'),('content="#4a0f0b"','content="#0a3350"'),('%23d8301f','%230f4c75')]
for a,b in R:
    assert a in head,a; head=head.replace(a,b)
import base64,os
enc=lambda f:base64.b64encode(open(f,'rb').read()).decode()
F='node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2'
shared=open('shared.js').read().rstrip()
def page(head,css,body,js):
    t=head+'<style>\n'+css+'</style>\n</head>\n<body>\n'+body+'\n<script>\n'+js.replace('@@SHARED@@',shared)+'</script>\n</body>\n</html>\n'
    return t.replace('@@FONT@@',enc(F)).replace('@@MINI@@',enc('mini.woff2'))
css=open('style.css').read()
index=page(head,css,body,open('app.js').read())
icon=re.search(r'<link rel="icon"[^>]*>',head).group(0)
lhead='<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Page not found | hixon.me</title>\n<meta name="claude:search" content="Playful page-not-found screen for hixon.me. Liquid glass drops fall, pile up, merge and can be thrown; the zero in 404 is a glass lens that swaps game pieces when poked; buttons shake the table or flip gravity.">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#0f4c75">\n'+icon+'\n'
defs='<svg class="scene" width="0" height="0" style="position:absolute" aria-hidden="true">'+scene[scene.index('<defs>'):scene.index('</defs>')+7]+'</svg>\n'
defs=re.sub(r'\n  <g id="i-.*?</g>(?=\n)','',defs,flags=re.S)
lost=page(lhead,css+open('lost.css').read(),defs+open('lost.html').read(),open('lost.js').read())
os.makedirs('site',exist_ok=True)
open('site/index.html','w').write(index);open('site/404.html','w').write(lost)
open('index.html','w').write(index.replace('<script>\n{','<script>\nself.STATUS_SAMPLE={sure:"up",proxmox:"up","pi-hole":"down"}; // preview only\n{',1))
print(len(index),len(lost))
