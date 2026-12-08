#!/usr/bin/env python3
# Uploads an EAS build's .ipa to App Store Connect through its API's build
# uploads, without Transporter or a Mac (8 Dec 2026, the user: "Try
# direct", build 3.1 (52) having waited 32 minutes in EAS Submit's queue on
# the Free plan; it uploaded and was processed in about 3 minutes):
# create the build upload, reserve the file (Apple answers with its upload
# operations, about 5 MB each), PUT each part, mark the file uploaded with
# its MD5, then wait until Apple has processed it.
#
#   python3 scripts/asc/upload.py .asc/AuthKey_855QSDAN34.p8 app.ipa 3.1 52
#
# The .ipa is the EAS build's artifact (`eas build:view <id> --json`,
# artifacts.applicationArchiveUrl). Cancel the build's EAS submission
# first, if one is queued, or Apple gets the build number twice.
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request

from asc import APP, Asc

key_path, ipa, version, number = sys.argv[1:5]
asc = Asc(key_path)
size = os.path.getsize(ipa)
md5 = hashlib.md5(open(ipa, "rb").read()).hexdigest()
print("ipa", size, "bytes, md5", md5, flush=True)

upload = asc.call("POST", "/v1/buildUploads", {"data": {
    "type": "buildUploads",
    "attributes": {"cfBundleShortVersionString": version, "cfBundleVersion": number, "platform": "IOS"},
    "relationships": {"app": {"data": {"type": "apps", "id": APP}}},
}})["data"]
upload_id = upload["id"]
print("build upload", upload_id, flush=True)

file = asc.call("POST", "/v1/buildUploadFiles", {"data": {
    "type": "buildUploadFiles",
    "attributes": {"assetType": "ASSET", "fileName": os.path.basename(ipa), "fileSize": size, "uti": "com.apple.ipa"},
    "relationships": {"buildUpload": {"data": {"type": "buildUploads", "id": upload_id}}},
}})["data"]
file_id = file["id"]
operations = file["attributes"].get("uploadOperations") or []
print("file", file_id, len(operations), "parts", flush=True)

with open(ipa, "rb") as source:
    for i, op in enumerate(operations):
        source.seek(op["offset"])
        part = source.read(op["length"])
        headers = {h["name"]: h["value"] for h in op.get("requestHeaders") or []}
        for attempt in range(4):
            try:
                req = urllib.request.Request(op["url"], data=part, method=op.get("method", "PUT"), headers=headers)
                with urllib.request.urlopen(req, timeout=300) as r:
                    r.read()
                break
            except (urllib.error.URLError, TimeoutError) as e:
                print(f"  part {i + 1}, attempt {attempt + 1}: {e}", flush=True)
                if attempt == 3:
                    raise SystemExit("upload failed")
                time.sleep(3 * 2**attempt)
        print(f"  part {i + 1}/{len(operations)} sent", flush=True)

asc.call("PATCH", f"/v1/buildUploadFiles/{file_id}", {"data": {
    "type": "buildUploadFiles",
    "id": file_id,
    "attributes": {"uploaded": True, "sourceFileChecksums": {"file": {"hash": md5, "algorithm": "MD5"}}},
}})
print("uploaded; processing", flush=True)

for _ in range(120):
    state = asc.call("GET", f"/v1/buildUploads/{upload_id}")["data"]["attributes"].get("state") or {}
    print(time.strftime("%H:%M:%S"), json.dumps(state), flush=True)
    if state.get("state") == "COMPLETE":
        break
    if state.get("state") == "FAILED":
        raise SystemExit("processing failed")
    time.sleep(20)
else:
    raise SystemExit("still processing after 40 minutes")
