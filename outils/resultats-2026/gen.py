import json, re, glob, sys, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, numpy as np
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white, black
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import stringWidth
SH={'FSU':'FSU','UNSA':'UNSA','FO':'FNEC\nFP-FO','CFDT':'SGEN-\nCFDT','SNALC':'SNALC','CGT':'CGT','SUD':'SUD','S2DE':'S2DE','AD':'A&D\nCFE-CGC','SNCL':'SNCL-\nSIES','CGTSUD':'CGT-\nSUD','X':'9e\nliste','SNAPEN':'SNAPEN','SNIES':'SNIES-\nSNASEN'}
R='#D7001B'; N='#1b2a4a'; GR='#2e7d4f'
F=lambda n:[x for x in glob.glob('/usr/share/fonts/**/'+n,recursive=True)][0]
pdfmetrics.registerFont(TTFont('D',F('DejaVuSans.ttf'))); pdfmetrics.registerFont(TTFont('DB',F('DejaVuSans-Bold.ttf')))
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10})
W,H=A4
nb=lambda s:re.sub(r'(\d) (\d)',lambda m:m.group(1)+' '+m.group(2),s).replace(' %',' %').replace(' pt',' pt').replace(' voix',' voix').replace(' siège',' siège')
def wrap(t,f,sz,w):
    out=[];cur=''
    for wd in t.split(' '):
        tr=(cur+' '+wd) if cur else wd
        if stringWidth(tr,f,sz)<=w: cur=tr
        else: out.append(cur); cur=wd
    if cur: out.append(cur)
    return out
fr=lambda v:f'{v:,}'.replace(',',' ')
pp=lambda v,d=2:(f'{v:.{d}f}'.replace('.',',')+' %')
sg=lambda v:('0,00' if abs(v)<0.005 else f'{v:+.2f}'.replace('.',','))
def dhondt(L,S):
    E=sum(v for *_,v,_ in L); q=[int(v*S/E+1e-9) for *_,v,_ in L]; r=[0]*len(L)
    for _ in range(S-sum(q)):
        i=max(range(len(L)),key=lambda j:(L[j][2]/(q[j]+r[j]+1),L[j][2])); r[i]+=1
    last=min(L[j][2]/(q[j]+r[j]) for j in range(len(L)) if q[j]+r[j])
    return q,r,E,last
class Doc:
    def __init__(s,fn): s.c=canvas.Canvas(fn,pagesize=A4); s.n=0
    def head(s,t,sub):
        c=s.c; c.setFillColor(HexColor(R)); c.rect(0,H-34*mm,W,34*mm,fill=1,stroke=0)
        c.setFillColor(white); c.roundRect(W-38*mm,H-31*mm,28*mm,28*mm,3*mm,fill=1,stroke=0)
        c.drawImage(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','img','logo-fnec.png'),W-37*mm,H-30*mm,26*mm,26*mm,mask='auto',preserveAspectRatio=True)
        c.setFillColor(white); c.setFont('DB',16); c.drawString(14*mm,H-14*mm,t)
        c.setFont('D',10.5); c.drawString(14*mm,H-22*mm,sub); c.setFont('D',8.5); c.drawString(14*mm,H-29*mm,"FNEC FP-FO · Académie d'Orléans-Tours · élections professionnelles 2026")
    def foot(s,t):
        s.n+=1; c=s.c; c.setFont('D',7.5); c.setFillColor(HexColor('#777')); c.drawCentredString(W/2,9*mm,t+f' · page {s.n}'); c.setFillColor(black); c.showPage()
    def tile(s,x,y,w,h,big,lab,col=N):
        c=s.c; c.setFillColor(HexColor('#f5f5f7')); c.roundRect(x,y,w,h,2.5*mm,fill=1,stroke=0)
        c.setFillColor(HexColor(col)); c.rect(x,y,1.6*mm,h,fill=1,stroke=0)
        c.setFont('DB',16); c.drawString(x+5*mm,y+h-10*mm,big); c.setFillColor(HexColor('#333')); c.setFont('D',8)
        yy=y+h-15*mm
        for l in lab.split('\n'): c.drawString(x+5*mm,yy,l); yy-=3.6*mm
    def tiles(s,y,items):
        tw=(W-28*mm-3*4*mm)/4
        for i,it in enumerate(items): s.tile(14*mm+i*(tw+4*mm),y,tw,25*mm,*it)
    def h2(s,y,t): s.c.setFont('DB',11.5); s.c.setFillColor(HexColor(N)); s.c.drawString(14*mm,y,t); s.c.setFillColor(black)
    def table(s,y,hdr,rows,xs,fo_idx=None,bold_last=False):
        c=s.c; c.setFillColor(HexColor(N)); c.rect(14*mm,y-1.6*mm,W-28*mm,5.6*mm,fill=1,stroke=0)
        def row(v,yy,b):
            c.setFont('DB' if b else 'D',8.2); c.drawString(xs[0]+1.5*mm,yy,v[0])
            for i,t in enumerate(v[1:],1): c.drawRightString(xs[i],yy,t)
        c.setFillColor(white); row(hdr,y,True); y-=5.4*mm
        for k,r in enumerate(rows):
            fo=(k==fo_idx); last=bold_last and k==len(rows)-1
            if fo: c.setFillColor(HexColor('#fde3e6')); c.rect(14*mm,y-1.6*mm,W-28*mm,5*mm,fill=1,stroke=0)
            elif k%2: c.setFillColor(HexColor('#f5f5f7')); c.rect(14*mm,y-1.6*mm,W-28*mm,5*mm,fill=1,stroke=0)
            c.setFillColor(HexColor(R) if fo else black); row(r,y,fo or last); y-=5*mm
        c.setFillColor(black); return y
    def bullets(s,y,pts,w=None):
        c=s.c; w=w or W-36*mm
        for t,b in pts:
            c.setFillColor(HexColor(R)); c.circle(16*mm,y+1.3*mm,1.3*mm,fill=1,stroke=0)
            c.setFillColor(HexColor(N)); c.setFont('DB',10)
            for l in wrap(nb(t),'DB',10,w): c.drawString(20*mm,y,l); y-=4.6*mm
            c.setFillColor(HexColor('#333')); c.setFont('D',9)
            for l in wrap(nb(b),'D',9,w): c.drawString(20*mm,y,l); y-=4.2*mm
            y-=2.5*mm
        c.setFillColor(black); return y
    def note(s,y,t):
        s.c.setFont('D',7.3); s.c.setFillColor(HexColor('#555'))
        for l in wrap(nb(t),'D',7.3,W-28*mm): s.c.drawString(14*mm,y,l); y-=3.4*mm
        s.c.setFillColor(black); return y

def scrutin(doc,k,d):
    L=sorted(d['listes'],key=lambda x:-x[2]); S=d['sieges']
    q,r,E,last=dhondt(L,S)
    off=[x[3] for x in L]; calc=[a+b for a,b in zip(q,r)]
    ok=off==calc
    names=[x[1] for x in L]; ids=[x[0] for x in L]
    fi=ids.index('FO') if 'FO' in ids else None
    if fi is not None:
        fo=L[fi]; fp=fo[2]/E*100; fs=fo[3]
        need=int(last*(fs+1))+1; manque=need-fo[2]
    else: fo=None; need=manque=None
    # chart 2026
    fig,ax=plt.subplots(figsize=(7.6,3.0),dpi=200)
    pc=[x[2]/E*100 for x in L]; col=[R if i=='FO' else N for i in ids]
    ax.bar(range(len(L)),pc,color=col)
    for i,(p,s_) in enumerate(zip(pc,off)): ax.text(i,p+.8,pp(p,1).replace(' ',' ')+(f'\n{s_} siège'+('s' if s_>1 else '') if s_ else ''),ha='center',fontsize=7.5,fontweight='bold' if ids[i]=='FO' else 'normal',color=col[i])
    ax.set_xticks(range(len(L))); ax.set_xticklabels([SH.get(i,n) for i,n in zip(ids,names)],fontsize=7.5)
    for t,i in zip(ax.get_xticklabels(),ids):
        if 'FP-FO' in t.get_text(): t.set_color(R); t.set_fontweight('bold')
    ax.set_ylim(0,max(pc)*1.22); ax.spines[['top','right']].set_visible(False); ax.set_ylabel('% des exprimés')
    fig.tight_layout(); fig.savefig(f'{k}_a.png'); plt.close()
    # PAGE 1
    doc.head(d['court']+' 2026 : résultats',d['titre'])
    y=H-34*mm-30*mm
    doc.tiles(y,([(pp(fp),f"FNEC FP-FO\n{fr(fo[2])} voix · {ids.index('FO')+1}e",R),(f'{fs} siège'+('s' if fs>1 else ''),f'sur {S} sièges',R)] if fo else [('Pas de liste','FNEC FP-FO absente\nde ce scrutin',R),(f'{S} sièges','à pourvoir')])+[((pp(d['participation']),'participation') if d.get('participation') else (fr(d['votants']),'votants') if d.get('votants') else ('–','participation\nnon relevée')),(fr(E),'suffrages exprimés'+(f"\n{fr(d['inscrits'])} inscrits" if d.get('inscrits') else ''))])
    y-=8*mm; doc.h2(y,'Résultats par liste')
    ih=(W-24*mm)*3.0/7.6; doc.c.drawImage(f'{k}_a.png',12*mm,y-3*mm-ih,W-24*mm,ih); y=y-3*mm-ih-6*mm
    rows=[[n,fr(v),pp(v/E*100),str(a),str(b),str(o)] for (i,n,v,o),a,b in zip(L,q,r)]
    rows.append(['Total exprimés',fr(E),'100 %',str(sum(q)),str(sum(r)),str(S)])
    xs=[14*mm,98*mm,122*mm,146*mm,166*mm,W-17*mm]
    y=doc.table(y,['Liste','Voix','%','Au quotient','Au reste','Sièges'],rows,xs,fi,True)
    y-=3*mm
    t=f"Quotient électoral : {fr(E)} exprimés ÷ {S} sièges = {E/S:.1f}".replace('.',',')+" voix. Sièges restants attribués à la plus forte moyenne."
    t+=(" Répartition recalculée : conforme à la proclamation." if ok else " ATTENTION : le recalcul diffère de l'affichage officiel.")
    t+=(f" Inscrits {fr(d['inscrits']) if d.get('inscrits') else 'non relevés'}, votants {fr(d['votants'])}, blancs ou nuls {fr(d['blancs'])}." if d.get('votants') else ' Inscrits et votants non relevés.')
    t+=" Source : tableau de résultats du bureau de vote électronique, relevé au rectorat le 10/12/2026 (sous réserve du procès-verbal)."
    doc.note(y,t)
    doc.foot('FNEC FP-FO · '+d['court']+' 2026')
    # PAGE 2 comparison
    if not d.get('r22'):
        doc.head(d['court']+' : comparaison 2022 → 2026','Évolution des voix, des pourcentages et des sièges')
        y=H-34*mm-14*mm
        c=doc.c; c.setFillColor(HexColor('#fff1cc')); c.roundRect(14*mm,y-30*mm,W-28*mm,30*mm,3*mm,fill=1,stroke=0); c.setFillColor(HexColor('#5c4100'))
        c.setFont('DB',11); c.drawString(20*mm,y-9*mm,'Résultats 2022 à compléter')
        c.setFont('D',9); yy=y-15*mm
        for l in wrap(nb(d.get('manque22','Les résultats 2022 de ce scrutin ne sont pas publiés en ligne. La comparaison sera ajoutée dès réception du procès-verbal 2022.')),'D',9,W-40*mm): c.drawString(20*mm,yy,l); yy-=4.4*mm
        y-=42*mm; doc.h2(y,'Ce qu’il faut retenir pour 2026'); y-=6*mm
        doc.bullets(y,d['analyse'])
        doc.foot('FNEC FP-FO · '+d['court']+' 2026')
        return dict(E=E,last=last,need=need,manque=manque,ok=ok,q=q,r=r)
    r22=d['r22']; E22=d['total22']
    cmp=[]
    for i,n,v,o in L:
        if i in r22: v2,s2=r22[i]; cmp.append([n,fr(v2),pp(v2/E22*100),str(s2),fr(v),pp(v/E*100),str(o),f'{v-v2:+d}'.replace('-','−'),sg(v/E*100-v2/E22*100),f'{o-s2:+d}' if o!=s2 else '='])
    aut=[x for x in L if x[0] not in r22]
    va=sum(x[2] for x in aut)
    cmp.append(['Autres listes*',fr(d['autres22']),pp(d['autres22']/E22*100),'0',fr(va),pp(va/E*100),'0',f"{va-d['autres22']:+d}",sg(va/E*100-d['autres22']/E22*100),'='])
    cmp.append(['Total exprimés',fr(E22),'','',fr(E),'','',f'{E-E22:+d}','',''])
    # chart
    org=[x for x in L if x[0] in r22]
    fig,ax=plt.subplots(figsize=(7.6,2.3),dpi=200); xx=np.arange(len(org)); w=.38
    p22=[r22[x[0]][0]/E22*100 for x in org]; p26=[x[2]/E*100 for x in org]
    c22=['#f3a6b0' if x[0]=='FO' else '#c9ccd6' for x in org]; c26=[R if x[0]=='FO' else N for x in org]
    ax.bar(xx-w/2,p22,w,color=c22); ax.bar(xx+w/2,p26,w,color=c26)
    for i,(a,b) in enumerate(zip(p22,p26)):
        ax.text(i-w/2,a+.6,f'{a:.1f}'.replace('.',','),ha='center',fontsize=7,color='#666'); ax.text(i+w/2,b+.6,f'{b:.1f}'.replace('.',','),ha='center',fontsize=7.5,fontweight='bold',color=c26[i])
    ax.set_xticks(xx); ax.set_xticklabels([x[1].replace(' ','\n',1) if len(x[1])>10 else x[1] for x in org],fontsize=8)
    for t,x in zip(ax.get_xticklabels(),org):
        if x[0]=='FO': t.set_color(R); t.set_fontweight('bold')
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(color='#c9ccd6',label='2022'),Patch(color=N,label='2026')],frameon=False); ax.spines[['top','right']].set_visible(False); ax.set_ylim(0,max(p22+p26)*1.15)
    fig.tight_layout(); fig.savefig(f'{k}_b.png'); plt.close()
    doc.head(d['court']+' : comparaison 2022 → 2026','Évolution des voix, des pourcentages et des sièges')
    y=H-34*mm-30*mm
    v2fo,s2fo=r22['FO']
    doc.tiles(y,[(sg(fp-v2fo/E22*100).replace('0,00','=')+' pt',f'FO : {pp(v2fo/E22*100)} → {pp(fp)}',R),(f"{fo[2]-v2fo:+d} voix".replace('-','−'),f'FO : {fr(v2fo)} → {fr(fo[2])}',R),
        (f'{fs-s2fo:+d} siège'.replace('+0','=') if fs!=s2fo else '= sièges',f'FO : {s2fo} en 2022, {fs} en 2026'),(sg(d['participation']-d['participation22'])+' pt',f"participation\n{pp(d['participation22'],1)} → {pp(d['participation'])}")])
    y-=8*mm; doc.h2(y,'Part des voix : 2022 et 2026')
    ih=(W-24*mm)*2.3/7.6; doc.c.drawImage(f'{k}_b.png',12*mm,y-3*mm-ih,W-24*mm,ih); y=y-3*mm-ih-6*mm
    xs=[14*mm,66*mm,84*mm,96*mm,116*mm,134*mm,146*mm,164*mm,180*mm,W-15*mm]
    fic=[i for i,r in enumerate(cmp) if r[0]=='FNEC FP-FO']
    y=doc.table(y,['Liste','Voix 22','% 22','S.','Voix 26','% 26','S.','Δ voix','Δ pt','Δ S.'],cmp,xs,fic[0] if fic else None,True)
    y-=4*mm; doc.h2(y,'Analyse'); y-=6*mm
    y=doc.bullets(y,d['analyse'])
    doc.note(y-1*mm,'* Autres listes 2026 : '+', '.join(f'{x[1]} {fr(x[2])}' for x in aut)+'. '+d['source22'])
    doc.foot('FNEC FP-FO · '+d['court']+' 2026')
    return dict(E=E,last=last,need=need,manque=manque,ok=ok,q=q,r=r)

def synth(doc,keys,D):
    rows=[];tot=0;totS=0
    for k in keys:
        d=D[k]; L=sorted(d['listes'],key=lambda x:-x[2]); E=sum(x[2] for x in L)
        f=[x for x in L if x[0]=='FO']
        if f:
            f=f[0]; r=L.index(f)+1; tot+=f[3]; totS+=d['sieges']
            rows.append([d['court'],fr(f[2]),pp(f[2]/E*100),f'{r}e / {len(L)}',f"{f[3]} / {d['sieges']}"])
        else:
            totS+=d['sieges']; rows.append([d['court'],'–','–','pas de liste',f"0 / {d['sieges']}"])
    doc.head('Élections professionnelles 2026 : bilan FO',"Académie d'Orléans-Tours · tous les scrutins académiques et départementaux")
    y=H-34*mm-30*mm
    doc.tiles(y,[(f'{tot} sièges','FNEC FP-FO\nsur '+str(totS)+' à pourvoir',R),(str(len(keys)),'scrutins'),(str(sum(1 for r in rows if r[4][0]!='0')),'scrutins où FO\nobtient un siège',R),('16 140','exprimés au CSA-A\n(FO 11,53 %)')])
    y-=8*mm; doc.h2(y,'Résultat FO par scrutin'); y-=6*mm
    i=[n for n,r in enumerate(rows) if r[4][0]!='0']
    c=doc.c
    xs=[14*mm,112*mm,138*mm,166*mm,W-17*mm]
    c.setFillColor(HexColor(N)); c.rect(14*mm,y-1.6*mm,W-28*mm,5.6*mm,fill=1,stroke=0); c.setFillColor(white); c.setFont('DB',8.2)
    for j,t in enumerate(['Scrutin','Voix FO','% FO','Rang','Sièges FO']):
        (c.drawString(xs[0]+1.5*mm,y,t) if j==0 else c.drawRightString(xs[j],y,t))
    y-=5.4*mm
    for n,r in enumerate(rows):
        hit=r[4][0]!='0'
        if hit: c.setFillColor(HexColor('#fde3e6')); c.rect(14*mm,y-1.6*mm,W-28*mm,5*mm,fill=1,stroke=0)
        elif n%2: c.setFillColor(HexColor('#f5f5f7')); c.rect(14*mm,y-1.6*mm,W-28*mm,5*mm,fill=1,stroke=0)
        c.setFillColor(HexColor(R) if hit else black); c.setFont('DB' if hit else 'D',8.2)
        c.drawString(xs[0]+1.5*mm,y,r[0])
        for j,t in enumerate(r[1:],1): c.drawRightString(xs[j],y,t)
        y-=5*mm
    c.setFillColor(black); c.setFont('DB',8.4); c.drawString(xs[0]+1.5*mm,y,'TOTAL'); c.drawRightString(xs[4],y,f'{tot} / {totS}'); y-=8*mm
    doc.h2(y,'À retenir'); y-=6*mm
    y=doc.bullets(y,D['_synth'])
    doc.foot('FNEC FP-FO · bilan des élections professionnelles 2026')

if __name__=='__main__':
    D=json.load(open('data.json')); keys=sys.argv[2:] or list(D)
    doc=Doc(sys.argv[1])
    if keys[0]=='SYNTH':
        keys=keys[1:]; synth(doc,keys,D)
    for k in keys: print(k,scrutin(doc,k,D[k]))
    doc.c.save()
