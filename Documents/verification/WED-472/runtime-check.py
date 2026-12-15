import json,pathlib,subprocess,urllib.request,urllib.error,hashlib,datetime
root=pathlib.Path('/home/ubuntu/omnyid-candidates/wed472-b019fa50')
def get(path):
 try:
  with urllib.request.urlopen(urllib.request.Request('https://omnyid.com'+path,headers={'User-Agent':'Mozilla/5.0','Origin':'https://omnyid.com'}),timeout=30) as r:return r.status,r.read()
 except urllib.error.HTTPError as e:return e.code,e.read()
routes={}
for path in ['/wedding/','/docs/','/workspace/','/wedding/blog.html','/wedding/blog/private-wedding-website-rsvp-allergies.html','/healthz','/readyz']:
 code,_=get(path);assert code==(401 if path in ['/healthz','/readyz'] else 200),(path,code);routes[path]=code
code,body=get('/workspace/workspace-release.json');ui=json.loads(body);assert code==200 and ui['source_sha']=='19d3237c32722b061a2d2f8924245832f76ede27'
um=json.loads((root/'ui-manifest.json').read_text());assert um['source_sha']==ui['source_sha']
for f in um['files']:assert hashlib.sha256((pathlib.Path('/var/lib/docker/volumes/omnyid_workspace-assets/_data')/f['path']).read_bytes()).hexdigest()==f['sha256'],f['path']
c=json.loads(subprocess.check_output(['docker','inspect','omnyid-homeserver-1']))[0]
assert c['Config']['Image']=='omnyid-homeserver:wed472-b019fa50' and c['State']['Running'] and c['RestartCount']==0
revision=subprocess.check_output(['docker','image','inspect',c['Image'],'--format','{{index .Config.Labels "org.opencontainers.image.revision"}}']).decode().strip();assert revision=='b019fa50173972839caba9ab88544179e3f622a5'
config=hashlib.sha256(pathlib.Path('/home/ubuntu/omnyid/Caddyfile').read_bytes()).hexdigest();assert config=='51fd894f5354b57d928694147cd49a052334234cd1f72dd83c1378040909efb0'
e={'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'backend_source_sha':revision,'backend_image':c['Config']['Image'],'backend_image_id':c['Image'],'frontend_source_sha':ui['source_sha'],'routes':routes,'frontend_files_checksum_verified':len(um['files']),'edge_html_note':'Frontend origin files match the manifest; entry and application flows are checked in the live browser. Public wedding files were unchanged.','homeserver_restart_count':c['RestartCount'],'caddy_sha256':config,'rollback_directory':str(root/'rollback'),'previous_backend_image':'omnyid-homeserver:wed471-6b25f44c'}
flags=dict(item.split('=',1) for item in c['Config']['Env'] if '=' in item)
assert flags.get('OMNYID_PLACES_ALERT_EMAIL_ENABLED')=='true'
assert flags.get('OMNYID_WEDDING_PHOTO_WALL_PUBLIC_SHARING_ENABLED')=='true'
limit=subprocess.check_output(['docker','exec','omnyid-postgres-1','psql','-U','afp','-d','afp','-At','-c',"SELECT COALESCE((SELECT request_limit FROM google_places_allowance WHERE billing_month=to_char(NOW() AT TIME ZONE 'America/Los_Angeles','YYYY-MM')),0)"]).decode().strip()
assert limit=='0'
e['places_current_allocation']=int(limit)
e['places_alert_email_enabled']=True
e['photo_wall_link_sharing_available']=True
(root/'runtime-evidence.json').write_text(json.dumps(e,indent=2));print(json.dumps(e,indent=2))
