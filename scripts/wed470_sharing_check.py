import datetime,hashlib,json,pathlib,secrets,subprocess,urllib.request,urllib.error,urllib.parse,uuid
BASE='http://127.0.0.1:18081';SHA='aa387963c3ba97aaa9964eda2fbcd410b9397096'
checks=[];accounts=[]
def sql(s):return subprocess.check_output(['docker','exec','-i','omnyid-staging-staging-postgres-1','psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=s.encode()).decode().strip()
def req(path,token=None,expect=200):
 h={'Origin':'https://omnyid.com'}
 if token:h['Authorization']='Bearer '+token
 try:
  with urllib.request.urlopen(urllib.request.Request(BASE+path,headers=h),timeout=30) as r:status=r.status;raw=r.read()
 except urllib.error.HTTPError as e:status=e.code;raw=e.read()
 assert status==expect,f'HTTP {status}, expected {expect}'
 return json.loads(raw) if status==200 else None
try:
 for role in ['owner','partner','planner','outsider']:
  uid='01'+uuid.uuid4().hex[:24].upper();token=secrets.token_hex(32)
  sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{uid}','wed470-{role}-{uuid.uuid4().hex[:10]}@staging.omnyid.test','password','Synthetic WED470 {role}',true); INSERT INTO auth_sessions(token,user_id,expires_at) VALUES('{hashlib.sha256(token.encode()).hexdigest()}','{uid}',NOW()+INTERVAL '1 hour');")
  accounts.append((uid,token))
 owner,partner,planner,outsider=accounts;plan='wedding_plan:wed470-'+uuid.uuid4().hex;space='response_workspace:wed470-'+uuid.uuid4().hex
 for account,role in [(owner,'owner'),(partner,'co_owner'),(planner,'seating_editor')]:
  sql(f"INSERT INTO wedding_plan_memberships(wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES('{owner[0]}','{plan}','{space}','{account[0]}','{role}','{owner[0]}');")
 path='/wedding/partners/task-responsibilities?'+urllib.parse.urlencode({'wedding_plan_id':plan,'response_workspace_id':space})
 req(path,expect=401);req(path,planner[1],403);req(path,outsider[1],403);checks.append('anonymous, seating-only and unrelated accounts denied')
 assert req(path,owner[1])['messages']==[]
 # Only synthetic private ledgers; production customer data is never used.
 for account,label,workspace,kind in [(owner,'Riley',space,'wedding_helper_responsibility'),(partner,'Jamie',space,'wedding_helper_responsibility'),(owner,'DO NOT LEAK',space+'-other','wedding_helper_responsibility'),(owner,'DO NOT LEAK',space,'private_diary')]:
  content=json.dumps({'task_id':label,'owner_label':label,'private_notes':'PRIVATE_SENTINEL'});meta=json.dumps({'wedding_plan_id':plan,'response_workspace_id':workspace,'contact_email':'PRIVATE_SENTINEL'})
  sql(f"INSERT INTO user_{account[0].lower()}.messages(id,thread_id,from_agent,to_agents,timestamp,type,kind,supertags,content,signature,metadata,attachments) VALUES('{uuid.uuid4().hex}','thread','private-author','[]',NOW(),'ledger','{kind}',ARRAY['wedding_helper_responsibility'],'{content}','','{meta}','[{{\"url\":\"PRIVATE_SENTINEL\"}}]');")
 for account in [owner,partner]:
  body=req(path,account[1]);assert {x['content']['owner_label'] for x in body['messages']}=={'Riley','Jamie'};assert 'PRIVATE_SENTINEL' not in json.dumps(body) and 'DO NOT LEAK' not in json.dumps(body)
 checks.append('both partners read minimal exact-plan task fields; other plans, private kind, contacts and attachments excluded')
 req(path.replace(urllib.parse.quote(space,safe=''),urllib.parse.quote(space+'-other',safe='')),partner[1],403);checks.append('workspace substitution denied')
 private=req('/notes/supertag-messages?tags=wedding_helper_responsibility&match=all&limit=100',partner[1]);assert not any(m.get('content',{}).get('owner_label')=='Riley' for m in private['messages']);checks.append('private notes endpoint remains account-local')
 sql(f"UPDATE wedding_plan_memberships SET status='revoked',revoked_at=NOW() WHERE member_user_id='{partner[0]}' AND wedding_plan_id='{plan}';")
 req(path,partner[1],403);assert len(req(path,owner[1])['messages'])==1;checks.append('revocation immediately removes access and revoked contributor records')
finally:
 for uid,_ in accounts:
  sql(f"DELETE FROM auth_sessions WHERE user_id='{uid}';")
pathlib.Path('sharing-evidence.json').write_text(json.dumps({'source_sha':SHA,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'checks':checks,'synthetic_sessions_revoked':True},indent=2));print(json.dumps({'checks':checks}))
