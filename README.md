<a name="top"></a>

# The Collection

![Next.js](https://img.shields.io/badge/Next.js-215D82?style=flat)
![SQLite](https://img.shields.io/badge/SQLite-306C58?style=flat)
![Docker](https://img.shields.io/badge/Docker-64519B?style=flat)

<a name="introduction"></a>

The Collection recommends hand-picked apps, command line tools and resources. Describe a task such as “take notes on my Mac” or browse by category, platform and tag. Each card opens the tool’s website or repository directly.

**Start Here** · [Finding Tools](#finding-tools) · [Managing Recommendations](#managing-recommendations) · [Test Locally](#test-locally)

## Contents

- **Explore** — [Finding Tools](#finding-tools) · [Browsing and Sharing](#browsing-and-sharing) · [Managing Recommendations](#managing-recommendations) · [Automatic Logos](#automatic-logos)
- **Set Up** — [Stack](#stack) · [Requirements](#requirements) · [Configuration (.env)](#configuration-env) · [Authentik Setup](#authentik-setup) · [Test Locally](#test-locally) · [Test Locally Using Docker](#test-locally-using-docker)
- **Operate** — [Server Deployment](#server-deployment) · [GitHub Actions](#github-actions) · [Security Notes](#security-notes)
- **Project** — [AI-Assisted Development](#ai-assisted-development) · [Contributions](#contributions) · [License](#license)

## Finding Tools

Browse alphabetically by default, switch to newest first or search for the best match. The colour scheme follows your device on first visit. The sun and moon button saves your choice in this browser across the directory and owner pages.

- The browser ranks published tools using names, tags, categories and descriptions. It recognises common task synonyms and platform names, then shows the evidence for each match. Partial matches are labelled.
- Asking for several platforms in a search requires all of them. The platform menu includes tools available on any selected platform.
- **Alternatives** appears when another published tool shares a specific task. Each match explains the shared purpose. Platform overlap and favourites help rank qualifying matches. A category, platform or toolkit alone cannot qualify a tool. Tick **Feature on the homepage when published** in the owner editor to highlight a tool above the unfiltered catalogue. In **Manage Tools**, find **Featured order** and use the arrows to move published picks. Each move saves automatically. The slash key focuses the finder.
- The finder makes no AI requests. The current search and filters appear in the URL so a results view can be shared.

[↑ Back to Top](#top) · [Contents](#contents)

## Browsing and Sharing

**My Toolkits** groups recommendations you choose. **Categories** groups them automatically and **Recently Added** shows the six most recently published tools. Use **Copy link** on a selected view to share it, including any active search or filters.

[↑ Back to Top](#top) · [Contents](#contents)

## Managing Recommendations

In the tool editor, tick existing toolkits or enter a name in **New toolkit** and save the tool. A tool can appear in several kits. Untick a kit and save to remove the tool from it.

The public menu only shows kits with published members. A kit disappears when its last member is removed. Names are used in shared links, so changing a name across all members will retire its old link.

Sign in as the owner and select **Add tool**. With OpenAI configured, pasting a URL or leaving the address field suggests a description, category and tags. You can turn automatic suggestions off before adding the URL. For an existing tool, use **Suggest with AI**.

Use public HTTPS addresses only for suggestions. The server fetches a bounded excerpt of the page, or a GitHub repository description and README. OpenAI receives this excerpt, the address without query parameters or fragments and a selection of published category and tag names.

If a page is inaccessible or lacks useful detail, try a more specific page or enter the details manually.

Check the proposed sentence, category and tags before applying them. The editor separately looks for platform support in the source and shows the relevant wording. Confirm the app runs on that platform. A guest OS, remote target or website alone is insufficient. Adding platforms keeps existing choices. Nothing is saved until you select **Save tool**.

Run `npm run --silent audit:platforms` against the configured database to review published tools. It contacts public product sites without calling OpenAI and prints one JSON record per product.

Check possible additions and unconfirmed labels against official downloads or installation instructions. A missing mention does not establish lack of support. The audit never changes records.

AI suggestions prioritise a precise task tag from the same vocabulary used for matching. Review it alongside the description before saving. Existing listings can match through recognised tags and descriptions without a new AI request.

Manual entry works without an AI key. The editor tidies repeated tags, spacing, capitalisation and known aliases on save. It reuses existing names and leaves unrelated entries untouched.

New tools default to drafts. Uploaded logos are stored in the data directory and public requests require a published entry.

### Automatic Logos

Leave the logo fields blank to use automatic artwork. The server looks up published website domains through Google S2 and GitHub owners through GitHub Avatars. Davit uses its supplied 256px artwork first. Provider responses are cached for a day. A GitHub avatar can represent several projects, so use a specific logo URL or upload for individual branding.

Uploads take precedence over URLs. Clear a URL or tick the option to remove an existing upload to return to automatic artwork. Failed manual images also fall back to automatic artwork, then initials.

[↑ Back to Top](#top) · [Contents](#contents)

## Stack

- Node.js 22
- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma
- SQLite
- Authentik OIDC for owner-only admin sign-in
- Docker and Docker Compose
- GitHub Container Registry
- GitHub Actions

[↑ Back to Top](#top) · [Contents](#contents)

## Requirements

Before running this project, install:

- Node.js 22
- npm
- Docker and Docker Compose, for container testing or server deployment
- OpenSSL, for generating a local session secret

[↑ Back to Top](#top) · [Contents](#contents)

## Configuration (.env)

1. Create a local `.env` file from the example file:

    ```bash
    cp .env.example .env
    ```

2. Update `.env` with values for your local setup:

    ```bash
    APP_URL=http://127.0.0.1:3000
    AUTHENTIK_ISSUER=https://auth.example.com/application/o/the-collection/
    AUTHENTIK_CLIENT_ID=replace-with-authentik-client-id
    AUTHENTIK_CLIENT_SECRET=replace-with-authentik-client-secret
    AUTHENTIK_ADMIN_EMAIL=nathan@autonate.dev
    SESSION_SECRET=replace-with-a-long-random-string
    DATABASE_URL=file:./data/the-collection.db
    DATA_DIR=./data
    OPENAI_API_KEY=
    ```

3. Generate a session secret:

    ```bash
    openssl rand -base64 48
    ```

Environment notes:

- `APP_URL` is the public base URL for the site. In production, use the deployed HTTPS URL.
- `AUTHENTIK_ISSUER` is the Authentik application issuer URL, usually `https://auth.example.com/application/o/<application-slug>/`.
- `AUTHENTIK_CLIENT_ID` and `AUTHENTIK_CLIENT_SECRET` come from the Authentik OAuth2/OpenID provider.
- `AUTHENTIK_ADMIN_EMAIL` is the only email address allowed to access the admin area. For this deployment it should be `nathan@autonate.dev`.
- `AUTHENTIK_REDIRECT_URI` is optional. If omitted, the app uses `APP_URL + /admin/auth/callback`.
- `SESSION_SECRET` signs admin session cookies. Keep it long, random, and stable for a deployment.
- `DATABASE_URL` controls the SQLite database path. Local npm development uses `file:./data/the-collection.db`.
- `DATA_DIR` is where uploaded logos and app data are stored. Local development can use `./data`.
- `OPENAI_API_KEY` is optional. Set it to enable the owner’s AI suggestions. Requests use `gpt-6-luna` and are billed to the OpenAI API project. Keep the key on the server. Restart the app after changing it.

[↑ Back to Top](#top) · [Contents](#contents)

## Authentik Setup

The app uses OpenID Connect. In plain English, The Collection sends you to Authentik, Authentik proves who you are, and then The Collection starts its own signed admin session only if the email claim is `nathan@autonate.dev`.

In Authentik:

1. Go to **Applications > Providers** and create an **OAuth2/OpenID Provider**.
2. Use these provider settings:
    - Name: `The Collection`
    - Client type: `Confidential`
    - Redirect URI: `https://your-collection-domain/admin/auth/callback`
    - Signing key: select an RSA signing key. The app requires RS256-signed ID tokens.
    - Subject mode: use the default unless you have a reason to change it.
    - Include the `openid`, `profile`, and `email` scope mappings.
3. Save the provider and copy the client ID and client secret into `.env`.
4. Go to **Applications > Applications** and create an application:
    - Name: `The Collection`
    - Slug: `the-collection`
    - Provider: the provider you created above
    - Launch URL: `https://your-collection-domain/admin/login`
5. Ensure the Authentik user for Nathan has the email address `nathan@autonate.dev`.
6. Set these values in the app `.env`:

    ```bash
    APP_URL=https://your-collection-domain
    AUTHENTIK_ISSUER=https://your-authentik-domain/application/o/the-collection/
    AUTHENTIK_CLIENT_ID=copy-from-authentik
    AUTHENTIK_CLIENT_SECRET=copy-from-authentik
    AUTHENTIK_ADMIN_EMAIL=nathan@autonate.dev
    SESSION_SECRET=generate-with-openssl-rand-base64-48
    ```

For local testing, add a second redirect URI in Authentik:

```text
http://127.0.0.1:3000/admin/auth/callback
```

Then set `APP_URL=http://127.0.0.1:3000` locally.

[↑ Back to Top](#top) · [Contents](#contents)

## Test Locally

1. Install dependencies:

    ```bash
    npm install
    ```

2. Create and update `.env` using the configuration steps above.

3. Create the SQLite database and seed sample tools:

    ```bash
    npm run db:init
    npm run db:seed
    ```

4. Start the app:

    ```bash
    npm run dev
    ```

5. Open `http://127.0.0.1:3000`.

6. Before handing off changes, run:

    ```bash
    npm run test
    npm run typecheck
    npm run lint
    npm run build
    ```

[↑ Back to Top](#top) · [Contents](#contents)

## Test Locally Using Docker

Docker is useful for checking the container before server deployment. The local Compose file builds the image from this repository, reads `.env`, publishes the app on `127.0.0.1:3000`, and stores app data in the `the-collection-data` Docker volume.

1. Start the local Docker stack:

    ```bash
    docker compose up --build
    ```

    The app will be available at `http://127.0.0.1:3000`.

2. Stop the stack:

    ```bash
    docker compose down
    ```

>[!Note]
The local Compose file is `docker-compose.yaml`. The production source Compose file is `docker-compose.prod.yaml`.

[↑ Back to Top](#top) · [Contents](#contents)

## Server Deployment

You can run this on your own server by pulling the latest Docker image from `ghcr.io/aut0nate/the-collection:${IMAGE_TAG:-latest}`.

Use the structure that fits your own environment and preferred deployment methods. For public-facing access, put the service behind HTTPS using a reverse proxy such as Nginx Proxy Manager, Caddy, Traefik, or another preferred option. In my environment, I am using Nginx Proxy Manager with a docker network named `edge-net`.

For most Docker-based deployments:

1. Create a directory in your chosen location on your server, for example `/opt/stacks/the-collection`.
2. Change into this directory.
3. Ensure the production Compose file is saved in this directory. In this repository the production source file is `docker-compose.prod.yaml`, but the associated GitHub Actions CI/CD workflow should save it as `docker-compose.yaml`.
4. Create a `.env` file:

    ```bash
    APP_URL=https://your-collection-domain
    AUTHENTIK_ISSUER=https://your-authentik-domain/application/o/the-collection/
    AUTHENTIK_CLIENT_ID=replace-with-authentik-client-id
    AUTHENTIK_CLIENT_SECRET=replace-with-authentik-client-secret
    AUTHENTIK_ADMIN_EMAIL=nathan@autonate.dev
    SESSION_SECRET=replace-with-a-long-random-string
    IMAGE_TAG=latest
    ```

    The production Compose file sets `DATABASE_URL=file:/app/data/the-collection.db` and `DATA_DIR=/app/data` inside the container. Do not set local paths such as `./data` for the production container.

    The production Compose file mounts the exact Docker volume named `the-collection-data`; do not allow Compose to create a project-prefixed replacement volume or the public site will appear empty.

5. Create the external Docker network or create your own and update the production Compose file accordingly.

    ```bash
    docker network create edge-net
    ```

6. Start the public image using the Compose file name on your server:

    ```bash
    docker compose -f docker-compose.yaml up -d
    ```

7. Configure your reverse proxy to the app container on port `3000`.
8. Verify the public URL after deployment.

Example production files:

- `docker-compose.prod.yaml`
- `docker-compose.yaml`
- `.env`

After deployment, verify:

- The public homepage loads.
- `/admin/login` loads.
- Admin login redirects to Authentik and returns to `/admin/tools`.
- Tool search and filters work.
- Data and logos remain available after restarting the container.

Back up the SQLite database and uploaded logos regularly from the `the-collection-data` Docker volume or from your chosen mounted storage location.

[↑ Back to Top](#top) · [Contents](#contents)

## GitHub Actions

- `CI - Validate and build` should run on pull requests and pushes to `main`.
- CI should install dependencies, run linting, run type checks, build the Next.js application, build a Docker image, and smoke test the container locally.
- Pull requests and pushes to `main` run checks only. A merge does not publish an image or deploy.
- After explicit approval for both publication and deployment, open **Actions → CD - Build and deploy → Run workflow**, select `main` and tick the confirmation. This runs both operations in sequence.
- The workflow checks the current commit and successful push CI before publication and again before deployment. If deployment is blocked after publication, the image may already exist. Review the run and the current server version before retrying.
- CD should build and push `ghcr.io/aut0nate/the-collection:latest` and `ghcr.io/aut0nate/the-collection:<commit-sha>`.
- CD should upload `docker-compose.prod.yaml` to the server as `docker-compose.yaml`, update `IMAGE_TAG` in the server `.env`, then run `docker compose pull` and `docker compose up -d`.
- Deployment SSH details should be stored in GitHub Actions secrets: `VPS_HOST`, `VPS_PORT`, `VPS_USER`, and `VPS_SSH_KEY`.
- Production runtime values should live in the server `.env`, not in the workflow files.

[↑ Back to Top](#top) · [Contents](#contents)

## Security Notes

- Do not commit `.env`.
- Keep `SESSION_SECRET` long and random.
- Keep the Authentik client secret in the deployment environment only.
- The admin login uses Authentik OIDC with state, nonce, PKCE, RS256 ID token verification, an owner email allow-list, and signed HTTP-only cookies. The app session cookie uses `SameSite=Lax` so the session is available after returning from Authentik.
- Store production secrets in the deployment environment or GitHub Actions secrets, not in the repository.
- Rotate the Authentik client secret if it is ever exposed, and rotate `SESSION_SECRET` if it is ever exposed. Rotating the session secret signs every existing admin session out.
- Public visitors only see published tools that are intended to be public.

[↑ Back to Top](#top) · [Contents](#contents)

## AI-Assisted Development

The Collection was built with **OpenAI Codex using GPT-5.5**. This repository includes an [`AGENTS.md`](./AGENTS.md) file, which provides structured instructions and context for AI coding agents. It defines expectations, constraints, and project-specific guidance to help keep contributions consistent and reliable.

[↑ Back to Top](#top) · [Contents](#contents)

## Contributions

Contributions, ideas, and suggestions are welcome.

If you have improvements, feature ideas, or bug fixes, feel free to open an issue or submit a pull request. All contributions are appreciated and help improve the project.

[↑ Back to Top](#top) · [Contents](#contents)

## License

This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.

[↑ Back to Top](#top) · [Contents](#contents)
