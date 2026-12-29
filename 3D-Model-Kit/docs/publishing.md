# Publishing the owner brief app

The app is one self-contained file (`intake/index.html`, built from `intake/src/`). It needs no server: everything
runs in the owner's browser, answers stay on the owner's device, and nothing is sent anywhere until the owner
downloads the package or presses "Send the package" (only shown when you switch on a build service).

## Your settings: who receives the packages

Copy `intake/config.example.json` to `intake/config.json`, fill it in, and build a personal copy:

```bash
python3 intake/build.py dist/index.html --config intake/config.json
```

| Setting | Effect in the app |
|---|---|
| `sendTo.name`, `sendTo.email`, `sendTo.note` | The welcome page and the last step say where to send the package, and offer a "Write the email" button (the owner attaches the zip) |
| `buildService.enabled`, `endpoint`, `token`, `label` | Adds "Send the package" on the last step: the zip is uploaded to `<endpoint>/api/briefs` and the app shows the model link when it is ready (`docs/api-contract.md`). Off by default. A token in a public page is visible to anyone: use one that only allows uploads, and rotate it |

`intake/config.json` is ignored by Git; the built file in `dist/` is what you share or publish.

## Four ways to share it

| Option | How | Good for |
|---|---|---|
| A. Send the file | Email, WhatsApp or Teams the built HTML file. The owner opens it in Edge, Chrome, Safari or Firefox | A few owners; nothing to host |
| B. A separate public repository with GitHub Pages | Create a new public repository (for example `home-brief-app`) holding only the built `index.html`. Settings, Pages, deploy from the main branch. The link is `https://<account>.github.io/home-brief-app/` | A stable link, free |
| C. This private repository, app only | Run the manual workflow **Publish the owner brief app** (`.github/workflows/publish-intake.yml`). It builds the app (with `intake/config.json` if you commit one) and uploads only that file to Pages; `projects/` is never published | Keeping one repository. Needs a GitHub plan that allows Pages on private repositories, and the site itself is public |
| D. Azure Static Web Apps | Create a Static Web App (free plan), connect it to the repository with `app_location: intake` (or to the `dist/` output), and keep `intake/staticwebapp.config.json` next to the app: it adds strict security headers | A Microsoft-hosted link with your own domain and sign-in if you want it |

Whatever you choose, never publish `projects/`: it holds owners' plans and answers.

### Azure Static Web Apps workflow (option D)

The Azure portal writes this workflow for you when you connect the repository. Its key lines:

```yaml
- uses: Azure/static-web-apps-deploy@v1
  with:
    azure_static_web_apps_api_token: ${{ secrets.AZURE_STATIC_WEB_APPS_API_TOKEN }}
    action: upload
    app_location: intake        # only the app folder is uploaded
    skip_app_build: true
```

## Check before you share

- Open the built file from your disk and walk through it once: attach a plan, read the layout, open a room, download
  the package, reopen it with "Open a saved brief".
- Validate it: `python3 scripts/syntax_check.py intake/index.html` prints OFFLINE OK (no external references).
- With a build service, test against the stand-in first: `node tools/mock-build-service.js` and set
  `"endpoint": "http://127.0.0.1:8787"`.

## Later: building the model on the spot

When the build service exists (`docs/api-contract.md`), switch it on in `intake/config.json`, rebuild, and publish
again. The owner then presses "Send the package" and gets a link to the 3D model when the coding agent has built it.
