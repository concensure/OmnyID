"""Isolated WED-469 staging checks. Never point this at production."""
import datetime,hashlib,json,pathlib,random,secrets,struct,subprocess,sys,urllib.request,urllib.error,uuid,zlib
BASE='http://127.0.0.1:18081';DB='omnyid-staging-staging-postgres-1';sha=sys.argv[1];assert len(sha)==40
s=json.loads(pathlib.Path('demo-session.json').read_text());token=s['token'];slug=s['vendor_slug'];vid=s['vendor_id'];checks=[]
def sql(q):return subprocess.check_output(['docker','exec','-i',DB,'psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=q.encode()).decode().strip()
def req(path,data=None,auth=token,method=None,expected=200,content='application/json'):
 headers={'Content-Type':content}
 if auth:headers['Authorization']='Bearer '+auth
 payload=json.dumps(data).encode() if data is not None and not isinstance(data,bytes) else data
 request=urllib.request.Request(BASE+path,data=payload,headers=headers,method=method)
 try:
  with urllib.request.urlopen(request,timeout=100) as r:code=r.status;body=r.read()
 except urllib.error.HTTPError as e:code=e.code;body=e.read()
 assert code==expected,(path,code,expected,body[:120] if code!=expected else '')
 try:return json.loads(body)
 except ValueError:return body
profile='/api/wedding/vendor/profile?vendor_slug='+slug
req(profile,auth=None,expected=401)
other='01'+uuid.uuid4().hex[:24].upper();other_token=secrets.token_hex(32)
sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{other}','{other.lower()}@demo.omnyid.invalid','password','Other synthetic owner',true);INSERT INTO auth_sessions(token,user_id,expires_at) VALUES('{hashlib.sha256(other_token.encode()).hexdigest()}','{other}',NOW()+INTERVAL '1 hour')")
req(profile,auth=other_token,expected=403);checks.append('profile rejects anonymous and unrelated accounts')
data=req(profile);details={'services':'Wedding ceremonies; Legals-only ceremonies','specialisms':'Intimate ceremonies','packages':'Fictional demo package A$850','languages':'English','travel_areas':'Sydney','faqs':'Is travel included? Please confirm.','availability':'Ask for your date.'}
req(profile,{'service_details':details},method='PUT');saved=req(profile);assert saved['service_details']==details
req(profile,{'service_details':{'services':'<script>bad</script>'}},method='PUT',expected=400)
req(profile,{'service_details':{'private_accounts':'no'}},method='PUT',expected=400)
req(profile,{'service_details':details},auth=other_token,method='PUT',expected=403);checks.append('service checkbox values round-trip; HTML unknown fields and cross-owner edits rejected')
public=req('/wedding/directory/'+slug,auth=None).decode();assert 'Fictional demo package A$850' not in public
sql(f"UPDATE wedding_vendor_owner_profile SET published_service_details=service_details WHERE vendor_id='{vid}'")
public=req('/wedding/directory/'+slug,auth=None).decode();assert 'Legals-only ceremonies' in public and 'Intimate ceremonies' in public;checks.append('draft service details remain private until approved published fields are updated')
receipt=sql(f"SELECT photo_licence_id FROM wedding_vendor_photo_licences WHERE vendor_id='{vid}' ORDER BY accepted_at DESC LIMIT 1");assert receipt
# A noisy image forces the size-bound resizing path, unlike a flat-colour fixture.
w,h=1800,1400;rng=random.Random(469);raw=b''.join(b'\0'+rng.randbytes(w*3) for _ in range(h))
def chunk(t,b):return struct.pack('!I',len(b))+t+b+struct.pack('!I',zlib.crc32(t+b)&0xffffffff)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')
boundary='wed469-'+secrets.token_hex(12);parts=[]
for k,v in {'vendor_slug':slug,'photo_licence_id':receipt,'alt_text':'Synthetic image size verification','is_cover':'true'}.items():parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="synthetic.png"\r\nContent-Type: image/png\r\n\r\n'.encode()+png+b'\r\n');parts.append(f'--{boundary}--\r\n'.encode());body=b''.join(parts)
req('/api/wedding/vendor/photos',body,auth=other_token,expected=403,content='multipart/form-data; boundary='+boundary)
upload=req('/api/wedding/vendor/photos',body,content='multipart/form-data; boundary='+boundary);asset=upload['asset_id'];sizes={}
for variant in ['full','medium','thumb']:
 image=req('/api/public/wedding/vendor/photos/'+asset+'/'+variant,auth=None);assert isinstance(image,bytes) and image[:4]==b'RIFF' and image[8:12]==b'WEBP' and len(image)<1_000_000;sizes[variant]=len(image)
public=req('/wedding/directory/'+slug,auth=None).decode();assert asset in public
checks.append('licensed noisy photo produces three WebP variants below one million bytes; public profile uses owner image')
sql(f"UPDATE wedding_vendor_owner_profile SET publication_visibility=jsonb_set(COALESCE(publication_visibility,'{{}}'::jsonb),'{{photos}}','false') WHERE vendor_id='{vid}'")
req('/api/public/wedding/vendor/photos/'+asset+'/medium',auth=None,expected=404);assert asset not in req('/wedding/directory/'+slug,auth=None).decode();checks.append('photo publication opt-out removes both public delivery and gallery references')
sql(f"UPDATE wedding_vendor_owner_profile SET publication_visibility=jsonb_set(publication_visibility,'{{photos}}','true') WHERE vendor_id='{vid}'")
req('/api/wedding/vendor/photos/'+asset+'?vendor_slug='+slug,method='DELETE',expected=200)
req('/api/public/wedding/vendor/photos/'+asset+'/medium',auth=None,expected=404);checks.append('withdrawn owner photo is immediately unavailable')
req('/healthz');checks.append('authenticated staging health responds')
e={'source_sha':sha,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'checks':checks,'image_variant_bytes':sizes};pathlib.Path('wed469-staging-evidence.json').write_text(json.dumps(e,indent=2));print(json.dumps(e,indent=2))
