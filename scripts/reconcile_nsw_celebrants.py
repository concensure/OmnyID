"""Prepare an idempotent, reviewable directory import; never connect to a database."""
import argparse, collections, hashlib, json, re, unicodedata
from pathlib import Path
import openpyxl

def normal(value):
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', str(value or '')).encode('ascii','ignore').decode().lower())

def prepare(workbook, baseline):
    sheet=openpyxl.load_workbook(workbook,read_only=True,data_only=True).active
    values=iter(sheet.values); keys=next(values)
    rows=[dict(zip(keys,row)) for row in values if row[0]]
    vendors=json.loads(Path(baseline).read_text(encoding='utf-8-sig'))
    ids={v['vendor_id']:v for v in vendors}; emails=collections.defaultdict(list)
    for v in vendors:
        if v.get('contact_email'): emails[v['contact_email'].lower().strip()].append(v)
    patches=[]; mapping=[]; used=set()
    supplemental={
      'Jaimee Powditch':('0429467807','https://www.thecountryroadcelebrant.com.au'),
      'Nadiana Albistur':('0449160404','https://www.celebratemenadi.com.au'),
      'Kristy Lovell-Meizer':('0405388146','https://www.doitwithlove.com.au/'),
      'SEENEY Adam,':('0431821954','https://www.weddingdiaries.com.au/marriage-celebrants/nsw/newcastle/')
    }
    for ordinal,r in enumerate(rows,2):
        match=ids.get(r['vendor_id']); method='vendor_id'
        if not match:
            possible=emails.get(str(r.get('email') or '').lower().strip(),[])
            if len(possible)>1: raise ValueError(f'Ambiguous email at row {ordinal}')
            match=possible[0] if possible else None; method='email' if match else 'new'
        if not match:
            possible=[v for v in vendors if normal(v['vendor_name'])==normal(r['name'])]
            if possible: raise ValueError(f'Name collision needs manual review at row {ordinal}')
        slug=re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',r['name']).encode('ascii','ignore').decode().lower()).strip('-')
        vid=match['vendor_id'] if match else f'celebrant-{slug}-{r["postcode"]}'
        if vid in used: raise ValueError(f'Duplicate identity {vid}')
        used.add(vid)
        call=str(r.get('encourages_direct_calls') or '').lower().startswith('yes')
        handle=str(r.get('instagram_handle') or '').strip().lstrip('@')
        if handle and not re.fullmatch(r'[A-Za-z0-9_.]{1,30}',handle): raise ValueError(f'Invalid Instagram row {ordinal}')
        phone=str(r.get('phone') or '').strip() or None
        evidence={'nsw_celebrant_workbook':{'file':'NSW celebrants.xlsx','row':ordinal,'sha256':hashlib.sha256(Path(workbook).read_bytes()).hexdigest(),'reconciled_on':'2026-12-15'}}
        if r.get('encourages_direct_calls') is not None: evidence['encourages_direct_calls']=call
        if handle:evidence['instagram_url']='https://www.instagram.com/'+handle+'/'
        if call and not phone and r['name'] in supplemental:
            phone,source=supplemental[r['name']]; evidence['phone_source']={'url':source,'checked_on':'2026-12-15'}
        website=str(r.get('website') or '').strip() or None
        if website and not website.startswith(('https://','http://')): website='https://'+website
        record={'vendor_id':vid,'vendor_slug':match['vendor_slug'] if match else vid,'vendor_name':match['vendor_name'] if match else r['name'],'category':'celebrant','service_area':f'{r["suburb"]}, NSW {r["postcode"]}','contact_email':r.get('email'),'contact_phone':phone,'website_url':website,'evidence':evidence,'new':match is None}
        patches.append(record); mapping.append({'row':ordinal,'vendor_id':vid,'slug':record['vendor_slug'],'match':method,'call_requested':call,'instagram':bool(handle)})
    return {'records':patches,'mapping':mapping,'summary':{'rows':len(rows),'new':sum(x['new'] for x in patches),'matched':sum(not x['new'] for x in patches),'call_requested':sum(x['call_requested'] for x in mapping),'instagram':sum(x['instagram'] for x in mapping)}}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('workbook');p.add_argument('baseline');p.add_argument('output');a=p.parse_args()
    result=prepare(a.workbook,a.baseline);Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(result['summary']))
