import datetime,hashlib,json,os,pathlib,secrets,subprocess,sys,urllib.request,urllib.error,uuid
BASE=os.environ.get('WED468_BASE','http://127.0.0.1:18081')
CONTAINER=os.environ.get('WED468_DB','omnyid-staging-staging-postgres-1')
SHA=sys.argv[1]; assert len(SHA)==40
checks=[]
def sql(statement):
 return subprocess.check_output(['docker','exec','-i',CONTAINER,'psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=statement.encode()).decode().strip()
def request(path,data=None,token=None,cap=None,expect=200):
 headers={'Content-Type':'application/json'}
 if token:headers['Authorization']='Bearer '+token
 if cap:headers['x-feedback-token']=cap
 req=urllib.request.Request(BASE+path,data=json.dumps(data).encode() if data is not None else None,headers=headers)
 try:
  with urllib.request.urlopen(req,timeout=40) as r:status=r.status;raw=r.read();heads=dict(r.headers)
 except urllib.error.HTTPError as e:status=e.code;raw=e.read();heads=dict(e.headers)
 assert status==expect,(path.split("?")[0],status,expect)
 try:return json.loads(raw),heads
 except ValueError:return raw.decode(),heads
uid=lambda:'01'+uuid.uuid4().hex[:24].upper()
accounts=[]
for role in ['vendor','couple','other','viewer']:
 user=uid();secret=secrets.token_hex(32);email='wed468-'+uuid.uuid4().hex+'@staging.omnyid.invalid'
 sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{user}','{email}','password','Synthetic WED468 {role}',true);INSERT INTO auth_sessions(token,user_id,expires_at) VALUES('{hashlib.sha256(secret.encode()).hexdigest()}','{user}',NOW()+INTERVAL '2 hours');")
 accounts.append((user,secret))
(owner,ot),(couple,ct),(other,xt),(viewer,vt)=accounts
vid=uid();slug='wed468-'+uuid.uuid4().hex[:10];sid=uid()
sql(f"INSERT INTO wedding_vendors(vendor_id,vendor_slug,vendor_name,category,service_area,claim_status,claimed_by_user_id,status) VALUES('{vid}','{slug}','Synthetic celebrant','celebrant','Sydney','verified','{owner}','active');INSERT INTO wedding_vendor_assistant_sessions(session_id,vendor_id,token_digest,owner_user_id,shared_at) VALUES('{sid}','{vid}','{hashlib.sha256(b'test').hexdigest()}','{couple}',NOW());INSERT INTO wedding_vendor_sales_journeys(journey_id,vendor_id,enquiry_thread_id,current_stage) VALUES('{uid()}','{vid}','{sid}','booked');")
base='/api/wedding/vendor/portal/feedback';q='?vendor_slug='+slug
request(base+q,token=xt,expect=403);checks.append('another account cannot read vendor feedback')
settings={'vendor_slug':slug,'review_url':'https://g.page/r/example/review','delay_days':3,'enabled':True}
request(base+'/settings',{**settings,'review_url':'https://www.google.com/url?q=https://evil.test'},ot,expect=400)
request(base+'/settings',settings,ot);checks.append('only bounded Google review links and neutral scheduling settings accepted')
date=(datetime.date.today()-datetime.timedelta(days=5)).isoformat()
b,_=request(base+'/bookings',{'vendor_slug':slug,'session_id':sid,'event_date':date},ot)
id=b['id'];cap=b['intake_url'].split('#token=')[1];assert cap not in sql(f"SELECT token_digest FROM wedding_vendor_feedback WHERE id='{id}'")
request(base+'/bookings',{'vendor_slug':slug,'session_id':sid,'event_date':date},ot,expect=400);checks.append('one intake per existing booked client; raw capability never stored')
path='/wedding/vendor-feedback/'+id
request(path,token=xt,expect=404);request(path,cap='x'*64,expect=404)
request(path,cap=cap,expect=404);checks.append('forwarded intake link cannot reveal private client records')
form,_=request(path,token=ct);assert form['can_submit'] and not form['allow_testimonial'] and not form['request_opt_in']
response={'expected_revision':form['revision'],'request_opt_in':True,'allow_testimonial':True,'allow_names':True,'allow_photos':False,'channels':['website'],'display_name':'Alex and Sam','rights_confirmed':True,'feedback':'A private concern','rating':1,'testimonial':'Our own submitted words.'}
request(path,response,ot,cap,expect=404);checks.append('vendor holding intake link cannot impersonate client consent')
request(path,response,ct)
low,_=request(path,token=ct);assert low['review_url']==settings['review_url']
request(path,response,ct,expect=409)
request(base+'/'+id+'/export'+q,token=ot,expect=404);checks.append('stale client revisions rejected; unapproved testimonials cannot be exported')
request(base+'/'+id,{'vendor_slug':slug,'action':'approve_testimonial','expected_revision':low['revision']},ot)
export,_=request(base+'/'+id+'/export'+q,token=ot);assert export['quote']==response['testimonial'] and export['channels']==['website'];assert 'A private concern' not in json.dumps(export)
request(base+'/'+id+'/export'+q,token=xt,expect=403);checks.append('approved export contains only client-authorised quote attribution and channels')
off={**settings,'enabled':False,'consent_enabled':False,'private_feedback_enabled':False,'testimonials_enabled':False,'review_tracking_enabled':False}
request(base+'/settings',off,ot)
request(base+'/settings',{**settings,'enabled':False},ot)
configured,_=request(base+q,token=ot)
assert all(configured['settings'][key] is False for key in ['consent_enabled','private_feedback_enabled','testimonials_enabled','review_tracking_enabled'])
checks.append('older clients omitting optional settings cannot re-enable disabled tools')
request(base+'/'+id+'/export'+q,token=ot,expect=400)
current,_=request(path,token=ct)
request(base+'/'+id,{'vendor_slug':slug,'action':'approve_testimonial','expected_revision':current['revision']},ot,expect=400)
request(path,{**response,'expected_revision':current['revision'],'feedback':'New disabled content'},ct,expect=400)
request('/api/wedding/vendor/portal/review-notes',{'vendor_slug':slug,'review_url':settings['review_url'],'review_text':'New review','rating':2},ot,expect=400)
assert current['review_url']==settings['review_url']
checks.append('disabled tools block new private feedback testimonial export approval and review tracking; public review remains neutral')
now,_=request(path,token=ct)
request(path,{**response,'expected_revision':now['revision'],'rating':None,'request_opt_in':False,'allow_testimonial':False,'allow_names':False,'display_name':'','channels':[]},ct)
high,_=request(path,token=ct);assert high['review_url']==low['review_url']
request(base+'/settings',{**settings,'testimonials_enabled':True},ot)
request(base+'/'+id+'/export'+q,token=ot,expect=404)
assert sql(f"SELECT count(*) FROM wedding_vendor_feedback_consents WHERE feedback_id='{id}'")=='2';checks.append('positive and negative feedback have identical public review access; withdrawal immediately blocks exports with consent history retained')
rotated,_=request(base+'/'+id,{'vendor_slug':slug,'action':'rotate_link','expected_revision':high['revision']},ot)
request(path,cap=cap,expect=404);request(path,cap=rotated['intake_url'].split('#token=')[1],expect=404);checks.append('neither replaced nor current link permits unauthenticated access')
current,_=request(path,token=ct)
request(base+'/'+id,{'vendor_slug':slug,'action':'cancel','expected_revision':current['revision']},ot);request(path,token=ct,expect=404);checks.append('cancelled booking stops form access and future requests')
request(base+'/settings',{**settings,'review_tracking_enabled':True},ot)
request('/api/wedding/vendor/portal/review-notes',{'vendor_slug':slug,'review_url':settings['review_url'],'review_text':'Public Google review entered by vendor','rating':2},ot)
dashboard,_=request(base+q,token=ot);assert dashboard['google_connected']==False and dashboard['reviews'][0]['source']=='vendor_recorded';checks.append('manual review notes cannot pretend to be provider imports')
request('/wedding/decision-coverage/review',{'sources':[],'topics':[],'consent':False},ct,expect=400)
request('/wedding/decision-coverage/review',{'sources':[{'id':'s','text':'Outdoor ceremony without shelter'}],'topics':[{'id':'coverage-topic:weather-backup','prompt':'Weather backup'}],'consent':True},ct,expect=503);checks.append('decision review requires consent and fails closed when funded inference is disabled')
# Worker remains disabled on staging: no real email/provider calls are permitted.
assert sql(f"SELECT request_state FROM wedding_vendor_feedback WHERE id='{id}'")=='pending'
v2=uid();slug2='wed468-other-'+v2.lower()
sql(f"INSERT INTO wedding_vendors(vendor_id,vendor_slug,vendor_name,category,service_area,claim_status,claimed_by_user_id,status) VALUES('{v2}','{slug2}','Other synthetic vendor','photographer','Sydney','verified','{other}','active')")
request(base+'/'+id+'/export?vendor_slug='+slug2,token=xt,expect=404)
request(base+'/'+id,{'vendor_slug':slug2,'action':'rotate_link','expected_revision':1},xt,expect=404)
request(base+'/bookings',{'vendor_slug':slug2,'session_id':sid,'event_date':date},xt,expect=400)
member=uid()
sql(f"INSERT INTO wedding_vendor_memberships(membership_id,vendor_id,member_email,user_id,role,status,invited_by_user_id) SELECT '{member}','{vid}',email,id,'viewer','active','{owner}' FROM users WHERE id='{viewer}'")
request(base+q,token=vt,expect=403)
sql(f"UPDATE wedding_vendor_memberships SET role='enquiry_manager' WHERE membership_id='{member}'")
request(base+q,token=vt)
request(base+'/'+id+'/export'+q,token=vt,expect=403)
sql(f"UPDATE wedding_vendor_memberships SET status='revoked' WHERE membership_id='{member}'")
request(base+q,token=vt,expect=403)
checks.extend(['an authorised second vendor cannot read mutate or create intake from another vendor session','viewer cannot read private feedback; enquiry manager cannot export; revocation removes access'])
request('/healthz',token=ct);checks.append('authenticated staging health responds successfully')

evidence={'source_sha':SHA,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'checks':checks,'provider_calls':'disabled in staging; no real clients contacted'}
pathlib.Path('feedback-evidence.json').write_text(json.dumps(evidence,indent=2));print(json.dumps(evidence,indent=2))
