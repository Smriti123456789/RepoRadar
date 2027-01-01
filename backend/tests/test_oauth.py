from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import httpx
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app


class ProviderTest(TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.enterContext(patch("app.api.auth.DB", Path(folder.name) / "accounts.db"))
        self.client = TestClient(app, headers={"origin": "http://127.0.0.1:5173"}, follow_redirects=False)
        self.auth = "/api/v1/auth/"
        self.enterContext(patch.object(settings, "github_client_id", "test"))
        self.enterContext(patch.object(settings, "github_client_secret", "test"))
        self.enterContext(patch("app.api.oauth.httpx.Client", side_effect=self.fake_client))

    def fake_client(self, **kwargs):
        return self.client_class(transport=httpx.MockTransport(self.provider), **kwargs)

    client_class = httpx.Client

    def provider(self, request):
        path = request.url.path
        if request.method == "POST":
            self.assertIn(b"code_verifier=", request.content)
            return httpx.Response(200, json={"access_token": "test-access"})
        self.assertEqual(request.headers["authorization"], "Bearer test-access")
        if path == "/user/repos":
            return httpx.Response(200, json=[{"full_name":"octo/project", "private":True}])
        if path == "/user/emails":
            return httpx.Response(200, json=[{"email":"git@example.org","primary":True,"verified":True}])
        return httpx.Response(200, json={"id":42, "login":"octo", "sub":"stable", "name":"Jane Doe",
                                  "email":"jane@example.org", "email_verified":True})

    def sign_in(self, connect=False):
        path = self.auth + "oauth/github"
        response = self.client.post(path, params={"connect": connect})
        self.assertEqual(response.status_code, 200, response.text)
        params = parse_qs(urlsplit(response.json()["url"]).query)
        self.assertEqual(params["code_challenge_method"], ["S256"])
        callback = path + "/callback"
        query = {"code":"sample", "state": params["state"][0]}
        self.assertEqual(self.client.get(callback, params=dict(query,state="bad")).status_code, 400)
        result = self.client.get(callback, params=query)
        self.assertEqual(result.status_code, 303)
        self.assertEqual(self.client.get(callback, params=query).status_code, 400)
        return result.headers["location"]

    def register(self, email):
        data = {"first_name":"Jane", "last_name":"Doe", "email":email, "password":"test-only-password"}
        self.assertEqual(self.client.post(self.auth+"signup", json=data).status_code, 201)

    def test_email_collision(self):
        self.register("git@example.org")
        self.client.post(self.auth+"logout")
        self.assertIn("existing", self.sign_in())
        self.assertIsNone(self.client.get(self.auth+"me").json())

    def test_production_redirect(self):
        with patch.object(settings, "api_origin", "https://example.org"):
            result = self.client.post(self.auth+"oauth/github")
            params = parse_qs(urlsplit(result.json()["url"]).query)
            self.assertEqual(params["redirect_uri"], ["https://example.org/api/v1/auth/oauth/github/callback"])

    def test_email_then_connect(self):
        self.register("jane@example.org")
        self.assertIn("connected", self.sign_in(True))
        user = self.client.get(self.auth+"me").json()
        self.assertEqual(user["github"], "octo")
        self.assertEqual(user["email"], "jane@example.org")
        self.assertEqual(self.client.get(self.auth+"github/repos").json()["repos"][0]["name"], "octo/project")
        with patch("app.api.repos.analyze_repository", return_value={"ok":True}) as analyze:
            res = self.client.get("/api/v1/repos/analyze/stream?url=octo/project")
            self.assertIn("result", res.text)
            self.assertEqual(analyze.call_args.kwargs["token"], "test-access")
        self.client.post(self.auth+"github/disconnect")
        self.assertEqual(self.client.get(self.auth+"github/repos").status_code, 401)
        self.assertIsNone(self.client.get(self.auth+"me").json()["github"])

    def test_github_sign_in_and_logout(self):
        self.assertIn("connected", self.sign_in())
        self.assertEqual(self.client.get(self.auth+"me").json()["email"], "git@example.org")
        self.client.post(self.auth+"logout")
        self.assertEqual(self.client.get(self.auth+"github/repos").status_code, 401)
