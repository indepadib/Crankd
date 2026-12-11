"""Small read-only test server for the production SSR smoke tests."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
import json
ren='https://www.renault.ma/vehicules-hybrides'
source=[ren+'/clio/configurateur.html',ren+'/nouvelle-clio/configurateur.html','https://byd-maroc.com/seal-u-dm-i']
brands={'Renault':'r','BYD':'b'}
models={'Clio':'clio','Nouvelle Clio':'new','Seal U PHEV':'seal'}
data={}
for i,(model,name,year,engine,gear,fuel,power,price,site) in enumerate([
 ('clio','Authentic+ TCe 100 CVT MY25',2025,'1.0 TCe 100','CVT','Essence',100,207500,source[0]),
 ('new','Evolution TCe 115 EDC MY26',2026,'TCe 115','EDC','Essence',115,221500,source[1]),
 ('seal','DM-i Confort',None,'DM-i',None,'Hybride rechargeable',None,None,source[2]),
 ('seal','DM-i Design',None,'DM-i',None,'Hybride rechargeable',None,None,source[2]),
]):
 data.setdefault(model, []).append(dict(id=str(i),model_id=model,name=name,model_year=year,engine=engine,gearbox=gear,fuel=fuel,power_hp=power,price_mad=price,price_type='unknown',availability='unverified',source_url=site,verified_at='2026-12-11T00:00:00Z'))
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  u=urlparse(self.path); q=parse_qs(u.query)
  value=lambda k:q.get(k,[''])[0].removeprefix('eq.')
  what=u.path.split('/')[-1]
  if what=='new_car_brands': rows=[{'id':brands[value('name')]}] if value('name') in brands else []
  elif what=='new_car_models': rows=[{'id':models[value('name')]}] if value('name') in models else []
  elif what=='new_car_versions': rows=data.get(value('model_id'),[])
  else: rows=[]
  b=json.dumps(rows).encode()
  self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
if __name__=='__main__':
 ThreadingHTTPServer(('127.0.0.1',49132),Handler).serve_forever()
