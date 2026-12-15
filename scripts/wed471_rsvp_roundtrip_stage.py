import runpy,json,datetime,pathlib
c=runpy.run_path(str(pathlib.Path(__file__).with_name('wed471_rsvp_access_stage.py')));req,sql,uid=c['req'],c['sql'],c['uid'];owner,guest,other=c['owner'],c['guest'],c['other']
req('/wedding/engagement/plan',owner[1])
schema='user_'+owner[0].lower();plan='wedding_plan:roundtrip:'+uid();workspace='response_workspace:roundtrip:'+uid()
sql(f"INSERT INTO wedding_plan_memberships(wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES('{owner[0]}','{plan}','{workspace}','{owner[0]}','owner','{owner[0]}')")
meta={'weddingPlanId':plan,'responseWorkspaceId':workspace};person='guest:roundtrip';event='event:ceremony';invitation='invitation:roundtrip';household='household:roundtrip'
def insert(kind,body):
 content=json.dumps(body).replace("'","''");metadata=json.dumps(meta)
 sql(f'''INSERT INTO "{schema}".messages(id,thread_id,from_agent,to_agents,timestamp,type,kind,subtype,content,signature,store_in_relational,metadata) VALUES('{uid()}','roundtrip','system://wedding-planning','[]',NOW(),'ledger','{kind}','{kind}','{content}','test',TRUE,'{metadata}')''')
insert('wedding_rsvp_setup',{'setup_id':'setup:roundtrip','revision':1,'status':'draft','host_label':'Alex and Jamie â€” Demo','event_id':event,'event_label':'Traditional wedding','event_date':'2027-05-01','event_local_time':'14:00','event_time_zone':'Australia/Sydney','response_deadline':'2027-04-01','encryption_key_id':'key:roundtrip','encryption_public_key_hex':'11'*32,'questions':[{'id':'attendance','enabled':True,'required':True,'sensitive':False},{'id':'dietary_requirements','enabled':True,'required':False,'sensitive':True}]})
insert('wedding_boundary_guest_profile',{'person_id':person,'display_name':'Jamie â€” Demo Guest','household_id':household,'contact_label':'private@example.invalid','dietary_note':'private sentinel'})
insert('wedding_boundary_event_invitation',{'invitation_id':invitation,'person_id':person,'event_id':event,'invitation_status':'invited','response_revision':1,'plus_one_allowed':False,'children_invited':False,'visible_to_guest':True})
body={'wedding_plan_id':plan,'response_workspace_id':workspace,'household_id':household,'invitation_ids':[invitation],'expires_at':(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=14)).isoformat(),'recipient_email':guest[2]}
created,_=req('/wedding/rsvp/capabilities',owner[1],body);cap=created['token'];grant=created['grant']['grant_id'];assert created['grant']['recipient_email']==guest[2]
scope,_=req('/wedding/rsvp/capabilities/open',guest[1],{'token':cap});assert len(scope['invitations'])==1 and 'private sentinel' not in json.dumps(scope) and 'private@example.invalid' not in json.dumps(scope)
response={'token':cap,'invitation_id':invitation,'person_id':person,'event_id':event,'attendance':'attending','expected_revision':1,'idempotency_key':'roundtrip-one','answers':{'dietary_requirements':'secret allergy'}}
req('/wedding/rsvp/capabilities/respond',guest[1],response,400)
response['answers']={};reply,_=req('/wedding/rsvp/capabilities/respond',guest[1],response)
count=sql(f'''SELECT count(*) FROM "{schema}".messages WHERE kind='wedding_rsvp_response' AND content->>'invitation_id'='{invitation}' ''');assert count=='1'
req('/wedding/rsvp/capabilities/respond',guest[1],response)
assert sql(f'''SELECT count(*) FROM "{schema}".messages WHERE kind='wedding_rsvp_response' AND content->>'invitation_id'='{invitation}' ''')=='1'
rotated,_=req('/wedding/rsvp/capabilities/'+grant+'/regenerate',owner[1],{k:body[k] for k in ['wedding_plan_id','response_workspace_id','expires_at']})
assert rotated['grant']['recipient_email']==guest[2]
req('/wedding/rsvp/capabilities/open',guest[1],{'token':cap},404)
req('/wedding/rsvp/capabilities/open',other[1],{'token':rotated['token']},403)
req('/wedding/rsvp/capabilities/open',guest[1],{'token':rotated['token']})
req('/wedding/rsvp/capabilities/'+rotated['grant']['grant_id']+'/revoke',owner[1],{k:body[k] for k in ['wedding_plan_id','response_workspace_id']})
req('/wedding/rsvp/capabilities/open',guest[1],{'token':rotated['token']},404)
e=json.loads(pathlib.Path('rsvp-access-evidence.json').read_text());e['checks']+=['real scoped grant creation and verified guest open strip private profile fields','plaintext allergy answers rejected','guest RSVP appends to couple ledger exactly once across replay','regeneration preserves recipient restriction and invalidates old token','revocation blocks replacement token'];pathlib.Path('rsvp-access-evidence.json').write_text(json.dumps(e,indent=2));print(json.dumps({'additional_checks':e['checks'][-5:]},indent=2))
