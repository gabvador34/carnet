#!/usr/bin/env python3
"""Construit aliments.json (base du suivi alimentaire) à partir de la table Ciqual et de aliments.txt.

1. curl -H 'Content-Type: application/json' -o ciqual.json https://ciqual.anses.fr/esearch/aliments/_search \
     -d '{"size":10000,"_source":["code","nomFr","groupeAfficheFr","compos.constNomFr","compos.compoTeneur"]}'
2. python3 -I outils/aliments.py ciqual.json outils/aliments.txt aliments.json

Règles : une valeur absente reste inconnue (null), jamais 0. « traces » vaut 0. « < x » vaut 0 quand x est négligeable,
et reste inconnue quand x dépasse 5 % de l'apport de référence européen (« < 20 µg » de sélénium ne veut pas dire zéro).
Le chlorure absent, ou incompatible avec le sodium, est déduit du sodium. Oxalates, phytates, caféine et sucres ajoutés sont des estimations :
Ciqual ne les donne pas. Oxalates : Wake Forest University (pour 100 g), complétée par la liste de Harvard reprise
par l'université de Chicago ; phytates : milieu des fourchettes publiées (Schlemmer et al. 2009) ; caféine : EFSA 2015.
"""
import json,re,sys

SRC,LIST,OUT=sys.argv[1:4] # -v en plus : aliments les moins renseignés
# clé, début du nom dans Ciqual, facteur vers l'unité de l'application, décimales
K=[('kcal',['Energie, N x facteur Jones, avec fibres (kcal','Energie, Règlement UE N° 1169/2011 (kcal'],1,0),
('prot',['Protéines, N x facteur de Jones','Protéines, N x 6.25'],1,1),('gluc',['Glucides'],1,1),('sucr',['Sucres'],1,1),('saj',None,1,1),
('fib',['Fibres'],1,1),('lip',['Lipides'],1,1),('ags',['AG saturés'],1,1),('la',['AG 18:2 9c,12c'],1,2),('ala',['AG 18:3 c9,c12,c15'],1,2),('epa',None,1,0),
('na',['Sodium'],1,1),('cl',['Chlorure'],1,1),('k',['Potassium'],1,0),('ca',['Calcium'],1,0),('p',['Phosphore'],1,0),('mg',['Magnésium'],1,0),
('fe',['Fer'],1,2),('zn',['Zinc'],1,2),('cu',['Cuivre'],1,2),('i',['Iode'],1,1),('se',['Sélénium'],1,1),('mn',['Manganèse'],1,2),
('va',None,1,0),('ret',['Rétinol'],1,0),('b1',['Vitamine B1 ou'],1,2),('b2',['Vitamine B2'],1,2),('b3',['Vitamine B3'],1,2),('b5',['Vitamine B5'],1,2),('b6',['Vitamine B6'],1,2),
('b9',['Vitamine B9 ou Folates totaux, équivalents','Vitamine B9 ou Folates totaux'],1,0),('b9s',['Acide folique (enrichissement)'],1,0),('b12',['Vitamine B12'],1,2),
('c',['Vitamine C'],1,1),('d',['Vitamine D ('],1,2),('e',['Alpha-tocophérol','Vitamine E'],1,2),('k1',['Vitamine K1'],1,1),
('ox',None,1,1),('phy',None,1,0),('caf',None,1,1),('alc',['Alcool'],1,1)]
KEYS=[k[0] for k in K]
VEG={'Légumes','Fruits','Noix et graines','Légumineuses','Pommes de terre et céréales'}

# apports de référence, règlement UE 1169/2011, dans l'unité de Ciqual ; pour le sodium, 6 g de sel
REF={'Sodium':2400,'Chlorure':800,'Potassium':2000,'Calcium':800,'Phosphore':700,'Magnésium':375,'Fer':14,'Zinc':10,'Cuivre':1,'Iode':150,'Sélénium':55,'Manganèse':2,
'Rétinol':800,'Beta-Carot':9600,'Vitamine B1 ou':1.1,'Vitamine B2':1.4,'Vitamine B3':16,'Vitamine B5':6,'Vitamine B6':1.4,'Vitamine B9':200,'Vitamine B12':2.5,'Vitamine C':80,'Vitamine D (':5,'Alpha-tocophérol':12,'Vitamine E':12,'Vitamine K1':75}
def num(s,n=''):
    if s is None: return None
    s=s.strip().replace(',','.')
    if not s or s=='-': return None
    if s.lower()=='traces': return 0.0
    if s.startswith('<'):
        ref=next((v for k,v in REF.items() if n.startswith(k)),None)
        return None if ref and float(s[1:])>.05*ref else 0.0
    return float(s)
def rnd(v,d):
    if v is None: return None
    v=round(v,d); return int(v) if v==int(v) else v

db={str(x['_source']['code']):x['_source'] for x in json.load(open(SRC,encoding='utf8'))['hits']['hits']}
def table(code):
    s=db[code];c={x['constNomFr']:num(x.get('compoTeneur'),x['constNomFr']) for x in s['compos']}
    def g(*pre):
        for p in pre:
            for n,v in c.items():
                if n.startswith(p) and v is not None: return v
        return None
    return s,g

def opts(s):
    o={}
    for p in s.split(';'):
        p=p.strip()
        if not p: continue
        k,_,v=p.partition('='); o[k]=v if '=' in p else True
    return o
def portions(s):
    r=[];m=0
    for i,p in enumerate(x for x in s.split(';') if x.strip()):
        n,g=p.rsplit(':',1)
        if n.endswith('*'): n=n[:-1];m=i
        r.append([n.strip(),float(g) if '.' in g else int(g)])
    return r,m

F=[];A=[];seen={}
for ln in open(LIST,encoding='utf8'):
    ln=ln.rstrip('\n')
    if ln.startswith('## '):
        n,p,*o=[x.strip() for x in ln[3:].split('|')];fam=n;F.append(n);fp=p;fo=opts(o[0] if o else '');continue
    if not ln.strip() or ln.startswith('#'): continue
    c,n,p,*o=[x.strip() for x in ln.split('|')]
    o={**fo,**opts(o[0] if o else '')}
    if 'phs' in o and 'phy' in fo and 'phy' not in opts(ln.split('|')[3] if ln.count('|')>2 else ''): o.pop('phy',None)
    s,g0=table(c);g=g0
    if 'cf' in o:
        s2,g2=table(o['cf'])
        def g(*pre,g0=g0,g2=g2):
            r=g0(*pre); return g2(*pre) if r is None else r
    id=c+('a' if 'ap' in o else '')
    assert id not in seen,(id,n,seen.get(id));seen[id]=n
    v={}
    for k,pre,mul,d in K: v[k]=g(*pre) if pre else None
    ep,dh=g('AG 20:5'),g('AG 22:6');v['epa']=None if ep is None and dh is None else ((ep or 0)+(dh or 0))*1000
    act,ret,bc=g('Activité vitaminique A'),v['ret'],g('Beta-Carot')
    v['va']=act if act is not None else None if ret is None and bc is None else (ret or 0)+(bc or 0)/12
    if fam in VEG:
        for k in('ret','b12'): v[k]=v[k] or 0
        if n not in('Champignons cuits','Champignons crus','Cèpes'): v['d']=v['d'] or 0
        if v['epa'] is None: v['epa']=0
    if fam in('Pains','Boissons','Matières grasses','Sel, herbes et condiments'):
        for k in('ret','b12','d'): v[k]=v[k] or 0
    if v['alc'] is None: v['alc']=0
    if v['b9s'] is None: v['b9s']=0
    if 'sel' in o:
        q=float(o['sel']);v['na']=(v['na'] or 0)+q*393;v['cl']=None
    if v['cl'] is not None and (v['na'] or 0)>20 and v['cl']<.3*v['na'] and not n.startswith('Eau'): v['cl']=None
    if v['cl'] is None and v['na'] is not None: v['cl']=v['na']*1.54
    su=v['sucr'];q=o.get('s','0' if fam in('Poissons et fruits de mer','Viandes','Abats','Œufs','Fromages','Laitages','Pommes de terre et céréales','Légumineuses') else None)
    if q=='L': v['saj']=None if su is None else max(0,su-(g('Lactose') or 0)-(g('Galactose') or 0))
    elif q not in(None,''): v['saj']=0 if float(q)==0 else None if su is None else su*float(q)
    for k in('ox','phy','caf'):
        x=o.get(k);v[k]=None if x in(None,'',True) else float(x)
    if 'caf' not in o: v['caf']=0
    if 'phs' in o:
        w=g('Eau');v['phy']=None if w is None else float(o['phs'])*(100-w)*10
    ps,m=portions(p or fp)
    a=[id,n,F.index(fam),ps,m,[rnd(v[k],d) for k,_,_,d in K]]
    x={}
    if 'liq' in o: x['l']=1
    if 'ph' in o: x['p']=1
    if 'ap' in o: x['a']=o['ap']
    if 'cf' in o: x['a']='Valeurs absentes de la table reprises de : '+s2['nomFr'].strip()+'.'
    if x: a.append(x)
    A.append(a)
open(OUT,'w',encoding='utf8').write('{"v":1,"src":"Ciqual 2025, Anses","k":'+json.dumps(KEYS,separators=(',',':'))+',"f":'+json.dumps(F,ensure_ascii=False,separators=(',',':'))+',"a":[\n'+',\n'.join(json.dumps(a,ensure_ascii=False,separators=(',',':')) for a in A)+'\n]}\n')
print(len(A),'aliments')
T='na cl k ca p mg fe zn cu i se mn va b1 b2 b3 b5 b6 b9 b12 c d e k1'.split()
if '-v' in sys.argv:
    for a in sorted(A,key=lambda a:-sum(a[5][KEYS.index(k)] is None for k in T)):
        r=[k for k in T if a[5][KEYS.index(k)] is None]
        if len(r)>1: print(a[0],a[1],len(r),*r)
