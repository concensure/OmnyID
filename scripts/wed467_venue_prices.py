"""Generate guarded, reversible SQL from reviewed public venue pricing evidence."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ROWS = json.loads((ROOT / 'Documents/design/wedding planner/venue-pricing/wed467-baselines.json').read_text())
def literal(value):
    return "'" + value.replace("'", "''") + "'"

def generate():
    seed = ['BEGIN;', 'CREATE TEMP TABLE wed467_input(vendor_id text, expected_name text, expected_website text, value jsonb) ON COMMIT DROP;']
    for row in ROWS:
        baseline = json.dumps(json.dumps(row['baseline'], separators=(',', ':')))
        values = [row['vendor_id'], row['expected_name'], row['expected_website'], baseline]
        seed.append('INSERT INTO wed467_input VALUES (' + ','.join(map(literal, values)) + ');')
    seed.append("""DO $$ BEGIN
 IF (SELECT count(*) FROM wed467_input i JOIN wedding_vendors v ON v.vendor_id=i.vendor_id AND v.vendor_name=i.expected_name AND v.website_url=i.expected_website AND v.category='venue') <> 7 THEN RAISE EXCEPTION 'Venue identity changed'; END IF;
 IF EXISTS(SELECT 1 FROM wedding_vendor_attributes a JOIN wed467_input i USING(vendor_id) WHERE a.attribute_key='seasonal_price_list' AND (a.value IS DISTINCT FROM i.value OR a.source_label IS DISTINCT FROM 'WED-467 reviewed baseline')) THEN RAISE EXCEPTION 'Existing seasonal evidence must be reviewed'; END IF;
END $$;
INSERT INTO wedding_vendor_attributes(vendor_id,attribute_key,value,status,confidence,authority,source_url,source_label,retrieved_at,valid_until,notes)
SELECT vendor_id,'seasonal_price_list',value,'estimated',0.3,'inferred','https://www.wedlockers.com.au/wedding-venues/sydney/','WED-467 reviewed baseline','2026-12-15T00:00:00Z','2028-06-15T00:00:00Z','Published package evidence; date-dependent planning range, not a quote. Existing price attributes preserved.' FROM wed467_input
ON CONFLICT(vendor_id,attribute_key) DO NOTHING;
COMMIT;""")
    rollback = ['BEGIN;']
    for row in ROWS:
        value = json.dumps(json.dumps(row['baseline'], separators=(',', ':')))
        rollback.append("DELETE FROM wedding_vendor_attributes WHERE vendor_id=" + literal(row['vendor_id']) + " AND attribute_key='seasonal_price_list' AND source_label='WED-467 reviewed baseline' AND value=" + literal(value) + '::jsonb;')
    rollback.append('COMMIT;')
    return '\n'.join(seed)+'\n', '\n'.join(rollback)+'\n'

if __name__ == '__main__':
    import sys
    output = Path(sys.argv[1]); output.mkdir(parents=True, exist_ok=True)
    for name, sql in zip(['seed.sql', 'rollback.sql'], generate()):
        (output/name).write_text(sql, encoding='utf-8', newline='\n')
