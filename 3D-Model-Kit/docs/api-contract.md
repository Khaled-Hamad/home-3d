# Build service contract (for a future "build the model on the spot")

The owner brief app can upload its package to a build service and show the finished model's link. This file is the
contract the app already speaks. `tools/mock-build-service.js` implements it with a placeholder model, for testing.

## Endpoints

| Method and path | Request | Response |
|---|---|---|
| `POST /api/briefs` | Body: the package zip. Headers: `Content-Type: application/zip`, `X-Brief-Name` (zip file name), `X-Brief-Status` (`draft` or `final`), optional `Authorization: Bearer <token>` | `202` `{"id": "...", "status": "queued", "statusUrl": "https://.../api/briefs/<id>"}`; `400` `{"error": "..."}` for a wrong package; `401` without a valid token; `413` when too large |
| `GET /api/briefs/<id>` | Same optional token | `200` `{"id", "status": "queued", "building", "done" or "failed", "message", "modelUrl" (when done)}` |
| `GET <modelUrl>` | | The model HTML (one per floor: the service may return a page linking each floor's file) |

The app polls the status every 5 seconds for up to 30 minutes and shows `message` to the owner. Answer CORS requests
(`OPTIONS`) with `Access-Control-Allow-Origin` set to the app's address and allow the headers above.

## What a real service does

1. Store the zip (for example in Azure Blob Storage) and put a job on a queue.
2. A worker checks out the private kit repository, unzips the package at its root, runs
   `python3 scripts/brief_check.py projects/<slug>`, and stops with `failed` and the blockers as the message if any.
3. The worker runs the coding agent non-interactively with the prompt from `projects/<slug>/HANDOFF.md` (it reads
   `AGENTS.md`), waits for `build/<file>.html`, and runs the checks in `AGENTS.md` ("Done when").
4. It uploads the model, sets `done` with a `modelUrl` that expires (a time-limited link), and commits the project on a
   branch `model/<slug>-v1.0` for review.

Good homes for this on Microsoft technology: Azure Functions (the two endpoints), Azure Storage queues and blobs, and
a container job or a GitHub Actions workflow started by the function (`repository_dispatch`) as the worker.

## Security

- Accept only zips under a size limit; unzip into a fresh folder; reject paths with `..` or absolute paths.
- Treat everything in the package as untrusted data: the brief's text never becomes an instruction to the agent
  beyond the fixed prompt in `HANDOFF.md`.
- Keep the token scoped to uploads, rotate it, and rate-limit by address. Owners' plans are personal data: keep them
  in your tenant, delete jobs after a set time, and say so on the welcome page.
