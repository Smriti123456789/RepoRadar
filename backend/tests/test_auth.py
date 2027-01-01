from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app, create_app


class AccountTest(TestCase):
    def test_guest_only(self):
        with patch("app.main.settings.guest_only", True), patch("app.api.auth.sqlite3.connect") as connect:
            client = TestClient(create_app())
            self.assertEqual(client.get("/api/v1/auth/me").status_code, 404)
            self.assertEqual(client.post("/api/v1/auth/oauth/github").status_code, 404)
            self.assertFalse(client.get("/api/v1/repos/status").json()["github_token_configured"])
            connect.assert_not_called()

    def test_session(self):
        with TemporaryDirectory() as tmp, patch("app.api.auth.DB", Path(tmp) / "test.db"):
            client = TestClient(app, headers={"Origin": "http://127.0.0.1:5173"})
            creds = {"email": "A@example.org", "password": "local-test-password"}
            profile = {"first_name": "Ada", "last_name": "Lovelace"}
            url = "/api/v1/auth/"
            self.assertEqual(client.post(url+"signup", json=creds).status_code, 422)
            registration = {**creds, **profile}
            self.assertEqual(client.post(url+"signup", json=registration).status_code, 201)
            self.assertEqual(client.get(url+"me").json(), dict(profile, email="a@example.org", github=None))
            self.assertEqual(client.post(url+"signup", json=registration).status_code, 409)
            token = client.cookies["rr_session"]
            self.assertEqual(client.post(url+"logout", headers={"Origin":"https://example.org"}).status_code, 403)
            self.assertEqual(client.post(url+"logout").status_code, 200)
            self.assertIsNone(client.get(url+"me", headers={"Cookie":"rr_session="+token}).json())
            self.assertEqual(client.post(url+"login", json=dict(creds,password="wrong-password")).status_code, 401)
            self.assertEqual(client.post(url+"login", json=creds).status_code, 200)
            self.assertNotEqual(client.cookies["rr_session"], token)
