"""Run against a local production build and PostgREST fixture; no JS or login."""
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from html.parser import HTMLParser
import html, json, urllib.parse, xml.etree.ElementTree as ET, sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:49133'
production='https://vrooq.com'
index='/voitures-neuves'
clio=index+'/renault-clio'
new=index+'/renault-nouvelle-clio'
seal=index+'/byd-seal-u-dm-i'
model_paths=[clio,new,seal]
trim_paths=[clio+'/authentic-plus-tce-100-cvt-my25',new+'/evolution-tce-115-edc-my26',seal+'/confort',seal+'/design']
all_paths=[index,*model_paths,*trim_paths]
def get(path,expected=200):
 try:
  with urlopen(Request(base+path,headers={'User-Agent':'Googlebot'}),timeout=12) as r: status,body=r.status,r.read()
 except HTTPError as e: status,body=e.code,e.read()
 assert status==expected,(path,status,body[:180])
 return body.decode()
class Page(HTMLParser):
 def __init__(self,raw):
  super().__init__(convert_charrefs=True);self.canonical=None;self.anchors=set();self.text=[];self.graphs=[];self.scripts=0;self.ld=False;self.feed(raw)
 def handle_starttag(self,t,a):
  a=dict(a)
  if t=='link' and a.get('rel')=='canonical': self.canonical=a.get('href')
  if t=='a': self.anchors.add(a.get('href'))
  if t=='script': self.scripts+=1; self.ld=a.get('type')=='application/ld+json'
 def handle_endtag(self,t):
  if t=='script': self.scripts-=1;self.ld=False
 def handle_data(self,s):
  if self.ld: self.graphs.append(json.loads(s))
  if not self.scripts: self.text.append(s)
 def readable(self):
  return " ".join(" ".join(self.text).split()).replace('.','')
pages={p:Page(get(p)) for p in all_paths}
assert 'Voitures neuves au Maroc' in pages[index].readable() and set(model_paths)<=pages[index].anchors
assert index in Page(get('/')).anchors
for path,page in pages.items(): assert page.canonical==production+path,(path,page.canonical)
for model,p in zip(model_paths,[[trim_paths[0]],[trim_paths[1]],trim_paths[2:]]):
 assert set(p)<=pages[model].anchors
for page in list(pages.values())[1:]:
 graph=page.graphs[0]['@graph']
 assert {x['@type'] for x in graph}=={'BreadcrumbList','Vehicle'}
 assert not any('offers' in x for x in graph)
assert '207500' in pages[clio].readable().replace(' ','')
assert '221500' in pages[new].readable().replace(' ','')
assert '14000' in pages[new].readable().replace(' ','')
assert clio in pages[new].anchors and new in pages[clio].anchors
assert all('Prix non vérifié au Maroc' in pages[p].readable() for p in [seal,*trim_paths[2:]])
assert set(x.text for x in ET.fromstring(get('/sitemap.xml')).findall('.//{*}loc'))=={production+p for p in all_paths}
assert production+'/sitemap.xml' in get('/robots.txt')
get(index+'/modele-invente',404)
get(seal+'/finition-inventee',404)
get(seal+'/confort/suffixe',404)
print('OK: 8 pages indexables, liens internes, canonicals, trois 404, prix sourcés, comparatif, JSON-LD, robots et sitemap.')
