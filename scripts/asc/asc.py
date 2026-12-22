# App Store Connect's API, signed with the team's API key (Key ID and
# Issuer ID in eas.json's submit profile). The key itself is the Expo
# Sensitive file variable ASC_API_KEY_P8: pulled into the git-ignored
# .asc/ for a release, deleted after; never committed. Needs PyJWT with
# cryptography (ES256).
import json
import time
import urllib.error
import urllib.request

import jwt

KEY_ID = "855QSDAN34"
ISSUER = "0a60297f-b58a-4010-8f6b-676b7817fbf2"
APP = "6832934485"  # Runway 35 (com.msro13.flighttrain)
# The external group "Testers" (21 Dec 2026; the External group before it,
# e38b4661-…, was gone). testflight.py finds the app's external group by
# itself if this one goes too.
EXTERNAL_GROUP = "0e7ad5b5-799e-460f-91c5-80a577d51eaa"


def external_group(asc: "Asc") -> tuple[str, str]:
    """The app's external TestFlight group: EXTERNAL_GROUP if it is still
    there, else the only external group the app has."""
    groups = [g for g in asc.call("GET", f"/v1/apps/{APP}/betaGroups?limit=50")["data"]
              if not g["attributes"]["isInternalGroup"]]
    for g in groups:
        if g["id"] == EXTERNAL_GROUP:
            return g["id"], g["attributes"]["name"]
    if len(groups) == 1:
        g = groups[0]
        print(f"EXTERNAL_GROUP is gone; using the external group {g['attributes']['name']} ({g['id']}): update asc.py")
        return g["id"], g["attributes"]["name"]
    names = ", ".join(f"{g['attributes']['name']} ({g['id']})" for g in groups) or "none"
    raise SystemExit(f"no external group to choose: EXTERNAL_GROUP is gone and the app's external groups are {names}")


class Asc:
    def __init__(self, key_path: str):
        self.key = open(key_path).read()

    def token(self) -> str:
        now = int(time.time())
        claims = {"iss": ISSUER, "iat": now, "exp": now + 1000, "aud": "appstoreconnect-v1"}
        return jwt.encode(claims, self.key, algorithm="ES256", headers={"kid": KEY_ID})

    def call(self, method: str, path: str, body: dict | None = None) -> dict:
        req = urllib.request.Request(
            "https://api.appstoreconnect.apple.com" + path,
            method=method,
            data=json.dumps(body).encode() if body else None,
            headers={"Authorization": "Bearer " + self.token(), "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req) as r:
                text = r.read()
                return json.loads(text) if text else {}
        except urllib.error.HTTPError as e:
            raise SystemExit(f"{method} {path}: {e.code} {e.read().decode()[:1500]}")
