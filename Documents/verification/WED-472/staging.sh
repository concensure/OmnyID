#!/bin/bash
set -euo pipefail
cd /home/ubuntu/omnyid-candidates/wed472-b019fa50
test "$(cat BUILD_COMPLETE)" = b019fa50173972839caba9ab88544179e3f622a5
cp /home/ubuntu/omnyid/docker-compose.oracle.staging.yml compose-staging.yml
python3 - <<'PY'
import pathlib,json,subprocess
entry=json.loads(subprocess.check_output(['docker','inspect','omnyid-homeserver-1','--format','{{json .Config.Entrypoint}}']))
pathlib.Path('staging-image.yml').write_text(json.dumps({'services':{'staging-homeserver':{'image':'omnyid-homeserver:wed472-b019fa50','entrypoint':entry,'environment':{'OMNYID_WEDDING_PHOTO_WALL_ENABLED':'true','OMNYID_WEDDING_PHOTO_WALL_PUBLIC_SHARING_ENABLED':'true','OMNYID_WEDDING_PHOTO_WALL_CONVERSION_ENABLED':'true','OMNYID_PLACES_ALERT_EMAIL_ENABLED':'false','OMNYID_ADMIN_EMAILS':'wed468-stage-operator@staging.omnyid.com','OMNYID_OPENROUTER_FUNDED_ENABLED':'false','OMNYID_VENDOR_FEEDBACK_DELIVERY_ENABLED':'false','OMNYID_WEDDING_RSVP_PUBLIC_ENABLED':'true','OMNYID_WEDDING_RSVP_SITE_ENABLED':'true','OMNYID_WEDDING_RSVP_PILOT_USER_IDS':''}}}}))
PY
docker compose --project-directory /home/ubuntu/omnyid --env-file /home/ubuntu/omnyid/.env.staging -p omnyid-staging -f compose-staging.yml -f staging-image.yml config --quiet
docker compose --project-directory /home/ubuntu/omnyid --env-file /home/ubuntu/omnyid/.env.staging -p omnyid-staging -f compose-staging.yml -f staging-image.yml up -d --no-deps --no-build staging-homeserver
ready=0
for i in $(seq 1 30); do
 code=$(curl --max-time 3 -s -o /dev/null -w '%{http_code}' http://127.0.0.1:18081/healthz || true)
 if [ "$code" = 401 ]; then ready=1;break;fi
 sleep 2
done
test "$ready" = 1
python3 wed472-stage.py b019fa50173972839caba9ab88544179e3f622a5
printf '%s\n' b019fa50173972839caba9ab88544179e3f622a5 > STAGING_CHECKED
