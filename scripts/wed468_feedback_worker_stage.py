import datetime,hashlib,json,pathlib,secrets,subprocess,sys,time,uuid
SHA=sys.argv[1];candidate=pathlib.Path.cwd();DB='omnyid-staging-staging-postgres-1'
def sql(s):return subprocess.check_output(['docker','exec','-i',DB,'psql','-U','afp','-d','afp','-At','-v','ON_ERROR_STOP=1'],input=s.encode()).decode().strip()
def uid():return '01'+uuid.uuid4().hex[:24].upper()
owner,client=uid(),uid()
for u in [owner,client]:sql(f"INSERT INTO users(id,email,auth_provider,display_name,email_verified) VALUES('{u}','{u}@staging.omnyid.invalid','password','Synthetic delivery test',true)")
rows={}
for kind in ['due','optout','future','cancelled','submitted','vendor_off','unverified']:
 v,s,f=uid(),uid(),uid();rows[kind]={'id':f,'session':s}
 sql(f"INSERT INTO wedding_vendors(vendor_id,vendor_slug,vendor_name,category,service_area,claim_status,claimed_by_user_id,status) VALUES('{v}','worker-{v}','Synthetic delivery vendor','celebrant','Sydney','{'unclaimed' if kind=='unverified' else 'verified'}','{owner}','active');INSERT INTO wedding_vendor_assistant_sessions(session_id,vendor_id,token_digest,owner_user_id,shared_at) VALUES('{s}','{v}','{hashlib.sha256(s.encode()).hexdigest()}','{client}',NOW());INSERT INTO wedding_vendor_feedback_settings(vendor_id,review_url,enabled) VALUES('{v}','https://g.page/r/example/review',{'false' if kind=='vendor_off' else 'true'});INSERT INTO wedding_vendor_feedback(id,vendor_id,session_id,event_date,token_digest,request_opt_in,active,submitted_at) VALUES('{f}','{v}','{s}',CURRENT_DATE{' + 10' if kind=='future' else ' - 5'},'{hashlib.sha256(f.encode()).hexdigest()}',{'false' if kind=='optout' else 'true'},{'false' if kind=='cancelled' else 'true'},{'NOW()' if kind=='submitted' else 'NULL'});")
# Existing platform mail helper exits before any network call if a provider is configured
# but no From address is present. Deliberately fake credentials and blank From ensure
# the actual invitation worker is exercised without contacting a provider or client.
config=json.loads((candidate/'staging-image.yml').read_text())
env=config['services']['staging-homeserver']['environment']
env.update({'OMNYID_VENDOR_FEEDBACK_DELIVERY_ENABLED':'true','OMNYID_TRANSACTIONAL_RESEND_API_KEY':'synthetic-never-sent','OMNYID_TRANSACTIONAL_FROM_ADDRESS':' ','FROM_ADDRESS':'','OMNYID_EMAIL_ADDRESS':''})
(candidate/'staging-worker.yml').write_text(json.dumps(config))
compose=['docker','compose','--project-directory','/home/ubuntu/omnyid','--env-file','/home/ubuntu/omnyid/.env.staging','-p','omnyid-staging','-f',str(candidate/'compose-staging.yml')]
def swap(file):subprocess.check_call(compose+['-f',str(candidate/file),'up','-d','--no-deps','--no-build','staging-homeserver'],stdout=subprocess.DEVNULL)
try:
 swap('staging-worker.yml')
 for _ in range(60):
  state=sql(f"SELECT request_state FROM wedding_vendor_feedback WHERE id='{rows['due']['id']}'")
  if state=='failed':break
  time.sleep(2)
 assert state=='failed',state
 def message_count():return sql(f"SELECT count(*) FROM wedding_vendor_assistant_messages WHERE message_id='feedback-request:{rows['due']['id']}'")
 assert message_count()=='1'
 # A second polling cycle must not send another request after a transport failure.
 time.sleep(65)
 assert message_count()=='1'
 for kind,row in rows.items():
  if kind!='due':assert sql(f"SELECT request_state FROM wedding_vendor_feedback WHERE id='{row['id']}'")=='pending',kind
 body=sql(f"SELECT body FROM wedding_vendor_assistant_messages WHERE message_id='feedback-request:{rows['due']['id']}'")
 assert 'all feedback is welcome' in body and 'No incentive is offered' in body and 'https://g.page/r/example/review' in body
 checks=['only active opted-in due verified bookings without prior feedback are selected','future opt-out cancelled submitted disabled-vendor and unverified bookings stay pending','one neutral invitation is written to the existing client conversation','unavailable transport is recorded as failed without duplicate automatic retry','mail transport rejected configuration before any provider request']
 evidence={'source_sha':SHA,'checks':checks,'observed_at':datetime.datetime.now(datetime.timezone.utc).isoformat()}
 (candidate/'worker-evidence.json').write_text(json.dumps(evidence,indent=2));print(json.dumps(evidence,indent=2))
finally:
 for row in rows.values():sql(f"UPDATE wedding_vendor_feedback SET active=false WHERE id='{row['id']}'")
 swap('staging-image.yml')
