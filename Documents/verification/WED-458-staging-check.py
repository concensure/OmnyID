import datetime, json, pathlib, secrets, subprocess, urllib.request, urllib.error, uuid
BASE='http://127.0.0.1:18081'
SHA='71a410696c915a4c8ddb6780ddc3e66d89d91c19'
evidence={'source_sha':SHA,'checks':[]}
def sql(statement):
    return subprocess.check_output(['docker','exec','-i','omnyid-staging-staging-postgres-1','psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=statement.encode()).decode().strip()
def request(path,data=None,token=None,expect=200):
    headers={'Content-Type':'application/json'}
    if token: headers['Authorization']='Bearer '+token
    req=urllib.request.Request(BASE+path,data=json.dumps(data).encode() if data is not None else None,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=45) as response: status=response.status; raw=response.read(); headers=dict(response.headers)
    except urllib.error.HTTPError as error: status=error.code; raw=error.read(); headers=dict(error.headers)
    if status!=expect: raise AssertionError(f'{path}: expected {expect}, got {status}: {raw[:350].decode(errors="replace")}')
    try: result=json.loads(raw)
    except ValueError: result={}
    return result,headers
suffix=uuid.uuid4().hex[:10]
plan='wed458-stage-'+suffix
workspace='wed458-room-'+suffix
accounts=[]
for role in ['owner','seating_viewer','seating_editor','outsider']:
    email=f'wed458-{role}-{suffix}@staging.omnyid.com'; password=secrets.token_hex(20)
    # No email provider is configured on this isolated stack.
    try: request('/auth/register',{'email':email,'password':password,'display_name':'Synthetic Seating Test'})
    except AssertionError as error:
        if 'got 201' not in str(error) and 'got 503' not in str(error): raise
    user=sql("UPDATE users SET email_verified=true WHERE email='"+email+"' RETURNING id;").splitlines()[0]
    session,_=request('/auth/login',{'email':email,'password':password})
    accounts.append((role,user,session['token']))
owner=accounts[0][1]; owner_token=accounts[0][2]
for role,user,token in accounts[:3]:
    sql(f"INSERT INTO wedding_plan_memberships(wedding_owner_user_id,wedding_plan_id,response_workspace_id,member_user_id,role,invited_by_user_id) VALUES('{owner}','{plan}','{workspace}','{user}','{role}','{owner}');")
scope={'wedding_plan_id':plan,'response_workspace_id':workspace}
expires=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=2)).isoformat()
publication={**scope,'expected_revision':0,'enabled':True,'expires_at':expires,'title':'Synthetic reception','event_information':'Dinner at 6 pm','show_chair':True,'show_tablemates':False,'show_meal':False,'link_name':'stage-test','guest_details':{'person-one':{'aliases':['Joe Garcia'],'meal':'PRIVATE MEAL'}}}
for role,user,token in accounts[1:]: request('/wedding/seating/publication',publication,token,403)
evidence['checks'].append('viewer/editor/outsider cannot publish')
query='?wedding_plan_id='+plan+'&response_workspace_id='+workspace
status,_=request('/wedding/seating/publication'+query,token=owner_token); assert status['revision']==0

def save_seating(revision,table):
    content={'ledger_kind':'wedding_seating_optimization','assignment_fingerprint':f'person-one:{table}', 'assignments':[
        {'personId':'person-one','personLabel':'José García','tableId':table,'tableLabel':table,'seatId':table+':seat:1','score':1,'reasonLabels':['PRIVATE RELATIONSHIP']},
        {'personId':'person-two','personLabel':'Taylor Secretname','tableId':table,'tableLabel':table,'seatId':table+':seat:2','score':1,'reasonLabels':[]}],
        'table_layout':[{'tableId':table,'label':table,'shape':'oval','capacity':4,'x':30,'y':25,'rotation':0,'widthMeters':2.4,'depthMeters':1.2,'layoutLocked':True}], 'floor_features':[]}
    msg={'thread_id':'01AAAAAAAAAAAAAAAAAAAAAAAA','from':'system://wedding-planning','to':['agent://wedding-planning'],'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'type':'ledger','kind':'wedding_seating_optimization','subtype':'wedding_seating_optimization','supertags':['wedding_seating'],'content':content,'metadata':{'weddingPlanId':plan,'responseWorkspaceId':workspace},'references':[{'type':'wedding_plan','target':plan},{'type':'response_workspace','target':workspace}]}
    result,_=request('/wedding/seating/projections',{**scope,'expected_revision':revision,'message':msg},owner_token)
    return result
save_seating(0,'Garden')
published,_=request('/wedding/seating/publication',publication,owner_token)
assert published['revision']==1
lookup='/wedding/seating/lookup/'+published['public_id']
request('/wedding/seating/publication',publication,owner_token,409)
evidence['checks'].append('publication optimistic revision conflict')
meta,headers=request(lookup,{'name':''}); assert meta['matches']==[]; assert headers.get('cache-control')=='no-store'
assert 'Secretname' not in json.dumps(meta)
evidence['checks'].append('anonymous metadata excludes guest names and disables caching')
for name in ['Jose Garcia','Jsoe Garcia','Joe Garcia']:
    found,_=request(lookup,{'name':name}); assert len(found['matches'])==1; assert found['matches'][0]['table']=='Garden'; assert found['matches'][0]['chair']=='1'; assert found['matches'][0]['tablemates']==[]; assert found['matches'][0]['meal'] is None
    assert 'PRIVATE' not in json.dumps(found) and 'Secretname' not in json.dumps(found)
none,_=request(lookup,{'name':'Jos'}); assert none['matches']==[]
evidence['checks'].append('accent typo alias lookup; no prefix directory or private notes')
save_seating(1,'Orchard')
updated,_=request(lookup,{'name':'Jose Garcia'}); assert updated['matches'][0]['table']=='Orchard'
evidence['checks'].append('lookup follows latest saved canonical seating revision')
publication.update(expected_revision=1,show_tablemates=True,show_meal=True)
request('/wedding/seating/publication',publication,owner_token)
opted,_=request(lookup,{'name':'Jose Garcia'}); assert opted['matches'][0]['tablemates']==['Taylor']; assert opted['matches'][0]['meal']=='PRIVATE MEAL'
evidence['checks'].append('optional meals and first names require publication opt-in')
publication.update(expected_revision=2,enabled=False)
request('/wedding/seating/publication',publication,owner_token)
request(lookup,{'name':'Jose Garcia'},expect=404)
publication.update(expected_revision=3,enabled=True)
request('/wedding/seating/publication',publication,owner_token)
sql(f"UPDATE wedding_seating_public_lookup SET expires_at=NOW()-interval '1 second' WHERE wedding_plan_id='{plan}';")
request(lookup,{'name':'Jose Garcia'},expect=404)
evidence['checks'].append('revocation and server-side expiry both close existing links')
request('/wedding/seating/import-review',{**scope,'text':'Taylor Jones'},accounts[1][2],403)
request('/healthz',token=owner_token)
evidence['checks'].append('authenticated staging health and import scope protection')
evidence['completed_at']=datetime.datetime.now(datetime.timezone.utc).isoformat()
pathlib.Path('/home/ubuntu/omnyid-candidates/wed458-71a41069/staging-evidence.json').write_text(json.dumps(evidence,indent=2))
print(json.dumps(evidence,indent=2))
