import base64,datetime,hashlib,json,os,pathlib,secrets,subprocess,urllib.request,urllib.error,uuid,sys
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
for role,verified in [('owner',True),('guest',True),('outsider',True),('unverified',False)]:
 user=uid();token=secrets.token_hex(32);email=role+'-'+uuid.uuid4().hex+'@demo.omnyid.invalid'
 sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{user}','{email}','password','WED471 demo {role}',{str(verified).lower()});INSERT INTO auth_sessions(token,user_id,expires_at) VALUES('{hashlib.sha256(token.encode()).hexdigest()}','{user}',NOW()+INTERVAL '2 hours')")
 accounts.append((user,token,email))
owner,guest,other,unverified=accounts
site=secrets.token_hex(18);plan='wedding_plan:wed471:'+uid();workspace='response_workspace:wed471:'+uid();grant=uid();cap=secrets.token_urlsafe(32)
projection={'contractVersion':1,'accessMode':'recipient_only','blocks':[{'id':'photo','type':'photo','content':{'assetRef':'public_wedding_asset:01ARZ3NDEKTSV4RRFFQ69G5FAV'}},{'id':'details','type':'details','content':{'address':'Private demo address'}}]}
sql(f"INSERT INTO wedding_rsvp_invitation_sites(owner_user_id,wedding_plan_id,response_workspace_id,site_id,publication_receipt_id,published_at,public_id,draft_site,draft_revision,publication_status,published_revision,published_projection) VALUES('{owner[0]}','{plan}','{workspace}','site-demo','receipt-demo',NOW(),'{site}','{{}}',1,'published',1,'{json.dumps(projection)}');INSERT INTO wedding_rsvp_capability_grants(grant_id,owner_user_id,wedding_plan_id,response_workspace_id,household_id,invitation_ids,token_digest,expires_at,recipient_email) VALUES('{grant}','{owner[0]}','{plan}','{workspace}','household-demo',jsonb_build_array('invitation-demo'),'{hashlib.sha256(base64.urlsafe_b64decode(cap+"=")).hexdigest()}',NOW()+INTERVAL '1 day','{guest[2]}')")
sql(f"INSERT INTO wedding_rsvp_invitation_site_assets(asset_id,owner_user_id,wedding_plan_id,response_workspace_id,object_key,width,height,bytes) VALUES('01ARZ3NDEKTSV4RRFFQ69G5FAV','{owner[0]}','{plan}','{workspace}','wed471/{site}',1,1,1) ON CONFLICT(asset_id) DO UPDATE SET owner_user_id=excluded.owner_user_id,wedding_plan_id=excluded.wedding_plan_id,response_workspace_id=excluded.response_workspace_id,object_key=excluded.object_key")
path='/wedding/rsvp/sites/public/'+site
req(path,status=403);req(path,other[1],status=403)
data,heads=req(path,guest[1]);assert data['blocks'][1]['content']['address']=='Private demo address' and heads['cache-control']=='private, no-store'
req('/wedding/rsvp/sites/assets/public/01ARZ3NDEKTSV4RRFFQ69G5FAV',status=403)
req('/wedding/rsvp/sites/assets/public/01ARZ3NDEKTSV4RRFFQ69G5FAV',other[1],status=403)
checks=['private photo endpoints reject anonymous and wrong accounts','anonymous and forwarded-link outsider cannot see private website','verified exact recipient can read invitation with no-store cache policy']
req('/wedding/rsvp/capabilities/open',body={'token':cap},status=403)
req('/wedding/rsvp/capabilities/open',other[1],{'token':cap},403)
body={'token':cap,'invitation_id':'invitation-demo','person_id':'guest-demo','event_id':'event-demo','attendance':'attending','expected_revision':1,'idempotency_key':'wed471-response'}
req('/wedding/rsvp/capabilities/respond',other[1],body,403)
checks.append('forwarded RSVP capability cannot be opened or submitted by another account')
sql(f"UPDATE wedding_rsvp_capability_grants SET recipient_email='{unverified[2]}' WHERE grant_id='{grant}'")
req(path,unverified[1],status=403);req('/wedding/rsvp/capabilities/open',unverified[1],{'token':cap},403)
checks.append('unverified matching account cannot access invitation or RSVP')
sql(f"UPDATE wedding_rsvp_capability_grants SET recipient_email='{guest[2]}',revoked_at=NOW() WHERE grant_id='{grant}'")
req(path,guest[1],status=403);req('/wedding/rsvp/capabilities/open',guest[1],{'token':cap},404)
checks.append('revocation removes recipient website and capability access')
sql(f"UPDATE wedding_rsvp_capability_grants SET revoked_at=NULL,expires_at=NOW()+INTERVAL '1 day',wedding_plan_id='other-plan' WHERE grant_id='{grant}'")
req(path,guest[1],status=403)
checks.append('same owner different wedding cannot authorise website access')
sql(f"UPDATE wedding_rsvp_capability_grants SET wedding_plan_id='{plan}',recipient_email=NULL WHERE grant_id='{grant}'")
req('/wedding/rsvp/capabilities/open',body={'token':cap},status=404)
checks.append('old unrestricted capability cannot bypass recipient-only website mode')
sql(f"UPDATE wedding_rsvp_invitation_sites SET publication_status='unpublished' WHERE public_id='{site}'")
req('/wedding/rsvp/capabilities/open',body={'token':cap},status=404)
checks.append('unpublishing does not reopen formerly blocked bearer access')
req('/healthz',guest[1])
pathlib.Path('rsvp-access-evidence.json').write_text(json.dumps({'source_sha':SHA,'checks':checks,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat()},indent=2))
print(json.dumps({'checks':checks},indent=2))
