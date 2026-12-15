import datetime,hashlib,json,pathlib,secrets,subprocess,urllib.request,urllib.error,uuid,sys,concurrent.futures
SHA=sys.argv[1];assert len(SHA)==40
BASE='http://127.0.0.1:18081'
def sql(s):return subprocess.check_output(['docker','exec','-i','omnyid-staging-staging-postgres-1','psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=s.encode()).decode().strip()
def req(path,token=None,body=None,status=200):
 h={'Origin':'https://omnyid.com','Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 try:
  with urllib.request.urlopen(urllib.request.Request(BASE+path,headers=h,data=json.dumps(body).encode() if body is not None else None),timeout=30) as r:code=r.status;raw=r.read();headers=dict(r.headers)
 except urllib.error.HTTPError as e:code=e.code;raw=e.read();headers=dict(e.headers)
 assert code==status,(path.split('?')[0],code,status,raw[:100])
 return (json.loads(raw) if code==200 else None),headers
uid=lambda:'01'+uuid.uuid4().hex[:24].upper()
accounts=[]
for role in ['owner','partner','outsider']:
 user=uid();token=secrets.token_hex(32);email=role+'-'+uuid.uuid4().hex+'@demo.omnyid.invalid'
 sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{user}','{email}','password','WED472 synthetic {role}',true);INSERT INTO auth_sessions(token,user_id,expires_at) VALUES('{hashlib.sha256(token.encode()).hexdigest()}','{user}',NOW()+INTERVAL '2 hours')")
 accounts.append((user,token,email))
owner,partner,other=accounts
req('/wedding/engagement/plan',owner[1])
plan='wedding_plan:wed472:'+uid();workspace='response_workspace:wed472:'+uid()
for account,role in [(owner,'owner'),(partner,'co_owner')]:
 sql(f"INSERT INTO wedding_plan_memberships(wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES('{owner[0]}','{plan}','{workspace}','{account[0]}','{role}','{owner[0]}')")
scope={'wedding_plan_id':plan,'response_workspace_id':workspace};query='?wedding_plan_id='+plan+'&response_workspace_id='+workspace
req('/wedding/photo-wall'+query,other[1],status=403)
req('/wedding/photo-wall',owner[1],dict(scope,expected_revision=0,idempotency_key='wall-'+uid(),kind={'kind':'wall_created','wall_id':uid(),'title':'Synthetic shared memories'}))
x,_=req('/wedding/photo-wall'+query,partner[1]);assert x['wall']['title']=='Synthetic shared memories'
checks=['unrelated account cannot read wall','accepted partner reads canonical owner wall']

req('/wedding/photo-wall',owner[1],dict(scope,expected_revision=1,idempotency_key='chapter-'+uid(),kind={'kind':'chapter_created','chapter_id':'all','title':'All','position':0}))
def upload(actor):
 import base64
 boundary='wed472'+uuid.uuid4().hex
 image=base64.b64decode('UklGRjwAAABXRUJQVlA4IDAAAADQAgCdASogABgAPm00lkekIyIhKAgAgA2JZQAAPaOgAP7z3wf/+N4/yXf277KAAAA=')
 fields={'wedding_plan_id':plan,'response_workspace_id':workspace,'purpose':'wedding_photo_wall_preview'}
 data=b''.join((f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n').encode() for key,value in fields.items())
 data+=(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="synthetic.webp"\r\nContent-Type: image/webp\r\n\r\n').encode()+image+(f'\r\n--{boundary}--\r\n').encode()
 request=urllib.request.Request(BASE+'/api/files/upload',data=data,headers={'Authorization':'Bearer '+actor[1],'Content-Type':'multipart/form-data; boundary='+boundary,'Origin':'https://omnyid.com'})
 try:
  with urllib.request.urlopen(request,timeout=30) as response:return response.status,json.load(response)
 except urllib.error.HTTPError as error:return error.code,None
assert upload(other)[0]==403
code,uploaded=upload(partner);assert code==200
photo={'photo_id':'synthetic-memory','chapter_id':'all','caption':'First dance · 1 May 2027','alt_text':'Synthetic colour sample','variant':{'object_ref':uploaded['attachment_id'],'charged_bytes':uploaded['size_bytes'],'width':32,'height':24,'format':'image/webp','quality':'preview'}}
req('/wedding/photo-wall',partner[1],dict(scope,expected_revision=2,idempotency_key='photo-'+uid(),kind={'kind':'photo_committed','photo':photo}))
x,_=req('/wedding/photo-wall'+query,owner[1]);assert len(x['wall']['photos'])==1
checks+=['outsider cannot upload into the shared wall','partner uploads and commits into owner scope','owner sees partner photo and caption']

req('/wedding/photo-wall/sharing',other[1],dict(scope,enabled=True),403)
created,_=req('/wedding/photo-wall/sharing',owner[1],dict(scope,enabled=True));token=created['token']
x,h=req('/wedding/photo-wall/shared',body={'token':token});assert set(x)=={'photos'} and len(x['photos'])==1 and x['photos'][0]['caption']=='First dance · 1 May 2027' and 'no-store' in h['cache-control']
checks+=['unrelated account cannot enable sharing','capability viewer gets only photos with no-store']
rotated,_=req('/wedding/photo-wall/sharing',partner[1],dict(scope,enabled=True))
req('/wedding/photo-wall/shared',body={'token':token},status=404)
req('/wedding/photo-wall/shared',body={'token':rotated['token']})
req('/wedding/photo-wall/sharing',owner[1],dict(scope,enabled=False))
req('/wedding/photo-wall/shared',body={'token':rotated['token']},status=404)
checks+=['partner can rotate links and old capability is invalid','off revokes capability']
created,_=req('/wedding/photo-wall/sharing',owner[1],dict(scope,enabled=True))
sql(f"UPDATE wedding_photo_wall_links SET expires_at=NOW()-INTERVAL '1 day' WHERE owner_user_id='{owner[0]}'")
req('/wedding/photo-wall/shared',body={'token':created['token']},status=404)
req('/wedding/photo-wall/shared',body={'token':'invalid'},status=404)
req('/wedding/photo-wall',body=dict(scope,expected_revision=1,idempotency_key=uid(),kind={'kind':'chapter_created','chapter_id':uid(),'title':'No','position':0}),status=401)
checks+=['expired and malformed capabilities are denied','viewing capability grants no anonymous mutation']
req('/admin/places-allowance',other[1],status=403)
month='synthetic-'+uuid.uuid4().hex
sql(f"INSERT INTO google_places_allowance(billing_month,request_limit) VALUES('{month}',5)")
def reserve(_):
 return sql(f"UPDATE google_places_allowance SET requests_reserved=requests_reserved+1 WHERE billing_month='{month}' AND requests_reserved<request_limit RETURNING requests_reserved")
with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:list(pool.map(reserve,range(30)))
assert sql(f"SELECT requests_reserved FROM google_places_allowance WHERE billing_month='{month}'")=='5'
sql(f"DELETE FROM google_places_allowance WHERE billing_month='{month}'")
checks+=['ordinary accounts cannot read operator allowance','30 concurrent SQL reservations stop exactly at five']
pathlib.Path('wed472-stage-evidence.json').write_text(json.dumps({'source_sha':SHA,'checks':checks},indent=2));print(json.dumps({'checks':checks}))
