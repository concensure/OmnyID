"""Read-only HTTP proof for every call/social row in the prepared import."""
import concurrent.futures, json, pathlib, sys, urllib.request
source=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
base=sys.argv[2].rstrip('/');sha=sys.argv[3]; failures=[]
records={r['vendor_id']:r for r in source['records']}
targets=[r for r in source['mapping'] if r['call_requested'] or r['instagram']]
def check(row):
    request=urllib.request.Request(base+'/wedding/directory/'+row['slug'],headers={'User-Agent':'OmnyID-WED-470-release-check','Origin':'https://omnyid.com'})
    try:
        with urllib.request.urlopen(request,timeout=25) as response: body=response.read().decode()
        if row['call_requested'] and 'Call for a consultation' not in body: return {'vendor_id':row['vendor_id'],'reason':'consultation action missing'}
        if row['instagram']:
            url=records[row['vendor_id']]['evidence']['instagram_url']
            if 'vendor-instagram-link' not in body or 'href="'+url+'"' not in body: return {'vendor_id':row['vendor_id'],'reason':'Instagram link mismatch'}
    except Exception as error:return {'vendor_id':row['vendor_id'],'reason':type(error).__name__}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    failures=[r for r in pool.map(check,targets) if r]
result={'backend_source_sha':sha,'base':base,'profile_pages_checked':len(targets),'call_rows':sum(r['call_requested'] for r in targets),'instagram_rows':sum(r['instagram'] for r in targets),'failures':failures}
pathlib.Path(sys.argv[4]).write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:v for k,v in result.items() if k!='failures'}));print('failures',len(failures))
sys.exit(bool(failures))
