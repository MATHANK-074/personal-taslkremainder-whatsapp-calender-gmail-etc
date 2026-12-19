# Aevora Phase 2 Security Remediation

This branch prepares Aevora for deployment but does not deploy it.

## Git tracking and history safety

- Baileys session paths are ignored and removed from the branch index without reading, rewriting, or deleting their working-tree contents.
- Previously committed Baileys session material must be treated as compromised.
- Before merging or publishing a release, the repository owner must rotate the WhatsApp session and revoke/rotate any credentials that may have been exposed.
- A separate, explicitly approved maintenance operation should remove the paths from shared Git history using an approved history-rewrite process, coordinate with all collaborators, force-push only after approval, and invalidate old clones.
- This branch does not rewrite shared history or force-push.

## WhatsApp authentication storage

Production defaults to the MongoDB-backed adapter in `server/services/whatsappMongoAuthState.js`. Each Baileys credential or key record is encrypted with `TOKEN_ENCRYPTION_KEY` before persistence and is scoped to the configured WhatsApp owner. Existing filesystem sessions are not read or migrated. A fresh pairing is required after the owner config and MongoDB secret are set.

Filesystem auth is available only when `WHATSAPP_AUTH_STORAGE=filesystem` and `NODE_ENV` is not `production`, for local compatibility testing.

## Deployment blockers before merge

- Reconnect the Vercel connector and inspect the existing project before changing it.
- Inspect Render services through the connected Render integration or dashboard.
- Set secrets through provider dashboards only; do not commit `.env` files.
- Set `CLIENT_URL` to the exact Vercel origin and `GOOGLE_CALLBACK_URL` to the exact Render callback URL.
- Configure the Google Cloud OAuth authorized redirect URI to match `GOOGLE_CALLBACK_URL` exactly.
- Run the local tests and an isolated deployment smoke test before enabling auto-deploy.
