import json, sys
from gen import *
import os
LOGO=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','img','logo-fnec.png')
import gen
D=json.load(open('data.json')); LF=json.load(open('listes_fo.json'))
SN={}  # adhérents SNETAA : fichier JSON passé en 2e argument (jamais dans le dépôt)
if len(sys.argv)>2: 
    for k,v in json.load(open(sys.argv[2])).items(): SN[k]=set(v)
def page1(doc,k,d):
    d=dict(d); d['r22']=None
    # page résultats seule : on réutilise scrutin() en coupant la page 2
    L=sorted(d['listes'],key=lambda x:-x[2]); S=d['sieges']; q,r,E,last=dhondt(L,S)
    ids=[x[0] for x in L]; fi=ids.index('FO') if 'FO' in ids else None
    import matplotlib.pyplot as plt
    fig,ax=plt.subplots(figsize=(7.6,3.0),dpi=200); pc=[x[2]/E*100 for x in L]; col=[R if i=='FO' else N for i in ids]
    ax.bar(range(len(L)),pc,color=col)
    for i,(p,s_) in enumerate(zip(pc,[x[3] for x in L])): ax.text(i,p+.8,pp(p,1).replace(' ',' ')+(f'\n{s_} siège'+('s' if s_>1 else '') if s_ else ''),ha='center',fontsize=7.5,fontweight='bold' if ids[i]=='FO' else 'normal',color=col[i])
    ax.set_xticks(range(len(L))); ax.set_xticklabels([SH.get(i,n) for i,n in zip(ids,[x[1] for x in L])],fontsize=7.5)
    for t in ax.get_xticklabels():
        if 'FP-FO' in t.get_text(): t.set_color(R); t.set_fontweight('bold')
    ax.set_ylim(0,max(pc)*1.22); ax.spines[['top','right']].set_visible(False); ax.set_ylabel('% des exprimés')
    fig.tight_layout(); fig.savefig(f'cr_{k}.png'); plt.close()
    doc.head(d['court']+' : résultats 2026',d['titre'])
    y=H-34*mm-30*mm
    fo=L[fi] if fi is not None else None
    doc.tiles(y,([(pp(fo[2]/E*100),f"FNEC FP-FO\n{fr(fo[2])} voix · {fi+1}e",R),(f"{fo[3]} siège"+('s' if fo[3]>1 else ''),f'sur {S} sièges',R)] if fo else [('Pas de liste','FNEC FP-FO absente',R),(f'{S} sièges','à pourvoir')])+[((pp(d['participation']),'participation') if d.get('participation') else ('–','participation\nnon relevée')),(fr(E),'suffrages exprimés'+(f"\n{fr(d['inscrits'])} inscrits" if d.get('inscrits') else ''))])
    y-=8*mm; doc.h2(y,'Résultats par liste')
    ih=(W-24*mm)*3.0/7.6; doc.c.drawImage(f'cr_{k}.png',12*mm,y-3*mm-ih,W-24*mm,ih); y=y-3*mm-ih-6*mm
    rows=[[n,fr(v),pp(v/E*100),str(a),str(b),str(o)] for (i,n,v,o),a,b in zip(L,q,r)]
    rows.append(['Total exprimés',fr(E),'100 %',str(sum(q)),str(sum(r)),str(S)])
    y=doc.table(y,['Liste','Voix','%','Au quotient','Au reste','Sièges'],rows,[14*mm,98*mm,122*mm,146*mm,166*mm,W-17*mm],fi,True)
    t=f"Quotient électoral : {fr(E)} exprimés ÷ {S} sièges = {E/S:.2f}".replace('.',',')+" voix ; sièges restants à la plus forte moyenne."
    if d.get('votants'): t+=f" Inscrits {fr(d['inscrits']) if d.get('inscrits') else 'non relevés'}, votants {fr(d['votants'])}"+(f", blancs ou nuls {fr(d['blancs'])}." if d.get('blancs') is not None else '.')
    t+=" Source : résultats proclamés au rectorat le 10/12/2026."
    doc.note(y-3*mm,t)
    doc.foot('FNEC FP-FO · compte rendu des élections professionnelles 2026')
def liste(doc,k):
    d=D[k]; n=[x for x in d['listes'] if x[0]=='FO'][0][3]
    L=LF[k]; c=doc.c
    doc.head('Liste FNEC FP-FO : '+d['court'],'Candidats dans l’ordre de la liste · adhérents SNETAA-FO surlignés')
    y=H-34*mm-12*mm
    c.setFont('D',8.5); c.setFillColor(HexColor('#333'))
    c.drawString(14*mm,y,nb(f"FO obtient {n} siège"+('s' if n>1 else '')+f" : titulaire{'s' if n>1 else ''} = rang{'s' if n>1 else ''} 1"+(f" à {n}" if n>1 else '')+f", suppléant{'s' if n>1 else ''} = rang{'s' if n>1 else ''} {n+1}"+(f" à {2*n}" if n>1 else '')+" (désignation dans l’ordre de la liste)."))
    y-=4*mm
    c.setFillColor(HexColor('#FFE680')); c.rect(14*mm,y-1.2*mm,4*mm,3.2*mm,fill=1,stroke=0); c.setFillColor(HexColor('#333')); c.drawString(20*mm,y,'adhérent(e) du SNETAA-FO'); y-=7*mm
    xs=[14*mm,27*mm,82*mm]
    rh=5.2*mm if len(L)<=24 else 4.9*mm
    c.setFillColor(HexColor(N)); c.rect(14*mm,y-1.6*mm,W-28*mm,5.6*mm,fill=1,stroke=0); c.setFillColor(white); c.setFont('DB',8.2)
    c.drawString(15.5*mm,y,'Rang'); c.drawString(xs[1],y,'Nom'); c.drawString(xs[2],y,'Affectation'); c.drawRightString(W-16*mm,y,'Résultat'); y-=rh+0.4*mm
    for i,(nom,info,*_ ) in enumerate(L):
        rang=i+1; sn=nom in SN.get(k,set()); st='élu(e) titulaire' if rang<=n else ('élu(e) suppléant(e)' if rang<=2*n else '')
        if sn: c.setFillColor(HexColor('#FFE680')); c.rect(14*mm,y-1.6*mm,W-28*mm,rh,fill=1,stroke=0)
        elif i%2: c.setFillColor(HexColor('#f5f5f7')); c.rect(14*mm,y-1.6*mm,W-28*mm,rh,fill=1,stroke=0)
        c.setFillColor(black); c.setFont('DB' if (sn or st) else 'D',8.2)
        c.drawRightString(21*mm,y,str(rang)); c.drawString(xs[1],y,nom+('  · SNETAA' if sn else ''))
        c.setFont('D',8); c.drawString(xs[2],y,info[:72])
        if st: c.setFillColor(HexColor(R)); c.setFont('DB',8); c.drawRightString(W-16*mm,y,st); c.setFillColor(black)
        y-=rh
    doc.foot('FNEC FP-FO · compte rendu des élections professionnelles 2026')
def recap(doc,keys):
    rows=[];tot=0;totS=0
    for k in keys:
        d=D[k]; L=sorted(d['listes'],key=lambda x:-x[2]); E=sum(x[2] for x in L); f=[x for x in L if x[0]=='FO']; totS+=d['sieges']
        if f: f=f[0]; tot+=f[3]; rows.append([d['court'],fr(f[2]),pp(f[2]/E*100),f'{L.index(f)+1}e / {len(L)}',f"{f[3]} / {d['sieges']}"])
        else: rows.append([d['court'],'–','–','pas de liste',f"0 / {d['sieges']}"])
    doc.head('Récapitulatif : sièges FNEC FP-FO',"Académie d'Orléans-Tours · élections professionnelles 2026")
    y=H-34*mm-30*mm
    doc.tiles(y,[(f'{tot} sièges',f'FNEC FP-FO\nsur {totS} à pourvoir',R),(str(len(keys)),'scrutins'),(str(sum(1 for r in rows if r[4][0]!='0')),'scrutins avec\nun siège FO',R),('42,32 %','participation\nau CSA-A')])
    y-=10*mm; c=doc.c; xs=[14*mm,112*mm,138*mm,166*mm,W-17*mm]
    y=doc.table(y,['Scrutin','Voix FO','% FO','Rang','Sièges FO'],rows+[['TOTAL','','','',f'{tot} / {totS}']],xs,None,True)
    # surligner lignes avec siège
    doc.foot('FNEC FP-FO · compte rendu des élections professionnelles 2026')
ORDER=['csaa','capa2','csasa','csasd18','csasd28','csasd36','csasd37','csasd41','csasd45','capa-perdir','capa-adj','capa-atrf','capa-inf','capd18','capd28','capd36','capd37','capd41','capd45','ccp-ens','ccp-aed','ccp-atss','ccma']
doc=Doc(sys.argv[1])
# page de garde
c=doc.c; c.setFillColor(HexColor(R)); c.rect(0,0,W,H,fill=1,stroke=0)
c.setFillColor(white); c.roundRect(W/2-30*mm,H-95*mm,60*mm,60*mm,5*mm,fill=1,stroke=0)
c.drawImage(LOGO,W/2-27*mm,H-92*mm,54*mm,54*mm,mask='auto',preserveAspectRatio=True)
c.setFillColor(white); c.setFont('DB',26); c.drawCentredString(W/2,H-125*mm,'Élections professionnelles 2026')
c.setFont('DB',18); c.drawCentredString(W/2,H-138*mm,"Académie d'Orléans-Tours"); c.setFont('D',13)
c.drawCentredString(W/2,H-152*mm,'Compte rendu des résultats de tous les scrutins'); c.drawCentredString(W/2,H-160*mm,'proclamés le 10 décembre 2026')
c.setFont('D',10); c.drawCentredString(W/2,40*mm,'FNEC FP-FO · Académie d’Orléans-Tours'); c.showPage()
for k in ORDER:
    page1(doc,k,D[k])
    if k in LF: liste(doc,k)
recap(doc,ORDER)
doc.c.save()
