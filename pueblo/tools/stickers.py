"""Copia los stickers a 300 px con nombres limpios y los agrupa en un paquete por tema."""
from PIL import Image; import glob,os,re,json,sys,base64,io
src,out=sys.argv[1],os.path.join(os.path.dirname(__file__),'..')
S=lambda s:set(s.split())
FR=S('a-decouvert a-mon-rythme allez-hop apero bof bonjour-2027 canon-aujourdhui ce-soir-on-danse cest-la-cata cest-le-bazar cest-parti ci-git-ma-motivation coucou-ma-belle coup-de-coeur douce-journee en-route et-voila fiere-de-moi fiesta-bonneannee fiesta-sante grasse-mat jai-craque jai-survecu-au-lundi jaime-les-gens-de-loin je-chante-faux je-dis-ca-je-dis-rien je-lai-fait je-le-merite je-mecoute jour-de-paie jour-de-repos journee-pyjama joyeux-anniversaire joyeux-noel le-droit-de-dire-non ma-patience-rip merci monte-le-son morte-de-fatigue nickel nimporte-quoi on-fait-le-pont on-refait-le-monde oups petit-a-petit prendre-soin-de-moi ras-le-bol respire soiree-cine soldes tout-est-sous-controle tout-ira-bien un-cafe-dabord vivement-le-week-end psy-batterie-2 psy-ca-va-passer psy-cerveau-en-surchauffe psy-changer-davis psy-de-mon-mieux psy-de-quoi-ai-je-besoin psy-demander-de-laide psy-devoirs-de-psy psy-emotions-legitimes psy-enfant-interieur psy-guerir psy-ici-et-maintenant psy-jai-pleure psy-je-me-choisis psy-je-me-parle-avec-douceur psy-je-ne-controle-pas-tout psy-je-ressens psy-jen-parle-a-ma-psy psy-jinspire psy-juste-une-emotion psy-lacher-prise psy-le-droit-daller-mal psy-le-progres psy-limites-en-travaux psy-mode-calme psy-moi-du-passe psy-mon-corps-me-parle psy-non-phrase-complete psy-poser-ses-limites psy-rendez-vous-psy psy-se-reposer psy-tout-ne-depend-pas psy-une-chose psy-une-pensee')
G={'col':S('acordeon aguardiente ajiaco arepa balcon bandeja-paisa bogota bunuelos cali cartagena chiva chocolate-con-queso colibri condor cumbia eje-cafetero empanada finca guatape hamaca lulo medellin mochila monserrate obleas orquidea palma-cera pandebono papaya ruana san-andres sancocho sombrero-vueltiao tamal tayrona tejo aguacate calzones-amarillos ano-viejo'),
'fra':S('baguette beret bretagne buche-de-noel cafe-en-terrasse calanques cannes cigale crepe crepe-choco-noisette croissant escargot fondue galette lac lavanda le-ski macarons marche mariniere marseille metro monaco mont-saint-michel muguet nice pain-au-chocolat pastis pate-a-tartiner petanque poisson-davril provence quatorze-juillet raclette rentree rose-bien-frais saint-tropez tour-eiffel vin-fromage voiliers'),
'plan':S('billetera billetera-euro billetes billetes-euro monedas monedas-euro marranito marranito-euro balanza cama cocinar mercado lavadora limpiador plancha platos aspiradora basura escoba tendedero diario libro reloj-arena mapa maleta maleta-ano train viaje velo carretera carro-musica peaje notas llave-corazon regalo bateria-social brujula audifonos'),
'calma':S('ancla arcoiris cerebro corazon corazon-curita crecer descanso divan dos-sillas escalera-luna espejo estrella flores frasco-calma iceberg lapida lluvia mariposa mascaras meditar mente-en-flor mente-enredada nina-interior-munecas nube-pasa panuelos regadera rompecabezas semaforo-emociones sol te cafe velitas copo hojitas espigas-trigo')}
data={}
cat={k:[] for k in('es','fr','calma','plan','col','fra','fiesta')}
for f in sorted(glob.glob(src+'/*.webp')):
    n=re.sub(r'-.{8}\.webp$','',os.path.basename(f)); g=None
    if n in FR or n.startswith('fr-'): g='fr'
    elif re.match(r'(psy|frase|dicho|humor|plata|musica|fiesta)-',n) or n in('hay-puente','fin-de-semana','tarde-pelicula'): g='es'
    else: g=next((k for k,v in G.items() if n in v),'fiesta')
    cat[g].append(n); im=Image.open(f).convert('RGBA'); im.thumbnail((300,300)); b=io.BytesIO(); im.save(b,'webp',quality=82,method=4); data[n]=base64.b64encode(b.getvalue()).decode()
open(out+'/stickers.js','w').write('window.STICKERS='+json.dumps({k:' '.join(v) for k,v in cat.items()},indent=0)+';\n')
os.makedirs(out+'/packs',exist_ok=True)
BASE='llave-corazon mercado metro corazon-curita coctel notas regalo marranito monedas crecer diario'.split()
for k,v in {'base':BASE,**cat}.items(): open(f'{out}/packs/{k}.json','w').write('[\n'+',\n'.join(json.dumps([n,data[n]]) for n in v)+'\n]\n')
print({k:len(v) for k,v in cat.items()}, cat['fiesta'])
