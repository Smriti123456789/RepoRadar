# Connect GitHub

Public analysis works without signing in. Use a [GitHub App](https://github.com/settings/apps/new) for GitHub sign-in and the repository picker.

1. Set the homepage to `http://127.0.0.1:5173` and the callback to `http://127.0.0.1:8002/api/v1/auth/oauth/github/callback`.
2. Leave webhooks and authorization during installation off. Grant **Read-only** access to repository Contents and Metadata and to account Email addresses.
3. Generate a client secret. In `backend/.env`, set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `GITHUB_APP_SLUG`. The slug follows `github.com/apps/` in the app’s public URL.
4. Install the app on your chosen repositories. An organization may require approval.
5. Restart FastAPI. Sign in with GitHub or use **Connect GitHub** in an existing profile. Open **Analyze → My repositories** and choose a repository. Use **Manage access** to adjust the installation, then refresh the list.

Accounts with matching email addresses are never automatically merged. Access is session-specific and expires after at most eight hours. Disconnecting removes the local connection. To revoke the grant, use GitHub settings.

## Hosting

The Vercel build sets `GUEST_ONLY` and `VITE_GUEST_ONLY`. Keep these enabled until the API has persistent storage. Local SQLite lives under `backend/.accounts` and cannot persist on Vercel Functions.

For a hosted account service, configure the HTTPS `API_ORIGIN`, exact frontend `CORS_ORIGINS`, `APP_ENV=production` and the frontend `VITE_API_BASE_URL`. Register the corresponding [callback URL](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/about-the-user-authorization-callback-url) ending in `/api/v1/auth/oauth/github/callback`. Keep callback query strings out of access logs.
