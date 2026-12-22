#!/usr/bin/env python3
# Sends a processed build to the testers: its What to Test (en-US), the
# external group ("Testers", asc.py's EXTERNAL_GROUP) and Beta App Review.
# The internal groups (Team (Expo) and 1) have every build already.
#
#   python3 scripts/asc/testflight.py .asc/AuthKey_855QSDAN34.p8 3.1 52 whats-new.txt
import sys
import time

from asc import APP, Asc, external_group

key_path, version, number, whats_new_path = sys.argv[1:5]
asc = Asc(key_path)
whats_new = open(whats_new_path).read().strip()

for _ in range(60):
    found = asc.call("GET", f"/v1/builds?filter[app]={APP}&filter[version]={number}&filter[preReleaseVersion.version]={version}&limit=1")["data"]
    state = found[0]["attributes"]["processingState"] if found else "not there yet"
    print("build", number, state, flush=True)
    if state == "VALID":
        break
    if state in ("FAILED", "INVALID"):
        raise SystemExit("processing " + state)
    time.sleep(30)
else:
    raise SystemExit("timed out")
build = found[0]["id"]

localizations = asc.call("GET", f"/v1/builds/{build}/betaBuildLocalizations")["data"]
english = next((l for l in localizations if l["attributes"]["locale"] == "en-US"), None)
if english:
    asc.call("PATCH", f"/v1/betaBuildLocalizations/{english['id']}", {"data": {
        "type": "betaBuildLocalizations", "id": english["id"], "attributes": {"whatsNew": whats_new}}})
else:
    asc.call("POST", "/v1/betaBuildLocalizations", {"data": {
        "type": "betaBuildLocalizations",
        "attributes": {"locale": "en-US", "whatsNew": whats_new},
        "relationships": {"build": {"data": {"type": "builds", "id": build}}}}})
print("What to Test set")

group, group_name = external_group(asc)
asc.call("POST", f"/v1/betaGroups/{group}/relationships/builds", {"data": [{"type": "builds", "id": build}]})
print("added to the external group", group_name)

review = asc.call("POST", "/v1/betaAppReviewSubmissions", {"data": {
    "type": "betaAppReviewSubmissions", "relationships": {"build": {"data": {"type": "builds", "id": build}}}}})
print("Beta App Review:", review["data"]["attributes"].get("betaReviewState"))
