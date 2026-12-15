"""Apply prepared public directory records transactionally with a complete row backup.

Run on the Oracle host: import_nsw_celebrants.py input.json container output-dir.
Does not send messages, create claims, or override published owner fields.
"""
import json, pathlib, subprocess, sys
data=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
container=sys.argv[2]; out=pathlib.Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
def sql(query):
    return subprocess.check_output(['docker','exec','-i',container,'sh','-c','psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At'],input=query.encode()).decode()
records=json.dumps(data['records']).replace("'","''")
ids=json.dumps([r['vendor_id'] for r in data['records']]).replace("'","''")
backup=out/'vendors-before.json'
if not backup.exists():
    backup.write_text(sql(f"SELECT COALESCE(json_agg(row_to_json(v)),'[]'::json) FROM wedding_vendors v WHERE vendor_id IN (SELECT jsonb_array_elements_text('{ids}'::jsonb));"),encoding='utf-8')
q=f"""BEGIN;
CREATE TEMP TABLE incoming AS SELECT * FROM jsonb_to_recordset('{records}'::jsonb) AS x(vendor_id text,vendor_slug text,vendor_name text,category text,service_area text,contact_email text,contact_phone text,website_url text,evidence jsonb);
INSERT INTO wedding_vendors(vendor_id,vendor_slug,vendor_name,category,service_area,contact_email,contact_phone,website_url,evidence,source_label,source_url,notes)
SELECT vendor_id,vendor_slug,vendor_name,category,service_area,contact_email,contact_phone,website_url,evidence,'User-provided NSW celebrants register workbook','https://marriage.ag.gov.au/','Imported directory details; current registration and availability must be confirmed with celebrant.' FROM incoming
ON CONFLICT(vendor_id) DO UPDATE SET
 contact_phone=COALESCE(NULLIF(wedding_vendors.contact_phone,''),EXCLUDED.contact_phone),
 contact_email=COALESCE(NULLIF(wedding_vendors.contact_email,''),EXCLUDED.contact_email),
 website_url=COALESCE(NULLIF(wedding_vendors.website_url,''),EXCLUDED.website_url),
 evidence=wedding_vendors.evidence || EXCLUDED.evidence,
 updated_at=NOW()
WHERE wedding_vendors.claim_status='unclaimed' AND wedding_vendors.status='active';
DO $$ BEGIN
 IF (SELECT count(*) FROM incoming i JOIN wedding_vendors v USING(vendor_id)) <> {len(data['records'])} THEN RAISE EXCEPTION 'Missing imported identities'; END IF;
 IF EXISTS(SELECT 1 FROM incoming i JOIN wedding_vendors v USING(vendor_id) WHERE i.evidence->>'encourages_direct_calls'='true' AND COALESCE(v.contact_phone,'')='') THEN RAISE EXCEPTION 'Missing callable number'; END IF;
END $$;
COMMIT;
SELECT json_build_object('matched_rows',count(*),'call_enabled',count(*) FILTER (WHERE v.evidence->>'encourages_direct_calls'='true'),'instagram',count(*) FILTER (WHERE COALESCE(v.evidence->>'instagram_url','')<>'')) FROM wedding_vendors v JOIN incoming i USING(vendor_id);
"""
result=sql(q); summary=json.loads(result.strip().splitlines()[-1]);summary['container']=container
(out/'import-result.json').write_text(json.dumps(summary,indent=2)+'\n',encoding='utf-8');print(json.dumps(summary))
