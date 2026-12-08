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
APP = "6832934485"  # Fly the Bus (com.msro13.flighttrain)
EXTERNAL_GROUP = "e38b4661-22a0-432b-a967-727d73d94536"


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
