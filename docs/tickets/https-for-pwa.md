# Serve production over HTTPS so the service worker can install

## Problem

Production is only reachable over plain HTTP at `http://friday:3113`. Browsers expose `navigator.serviceWorker` only in a secure context (HTTPS or `localhost`), so the service worker never registers there, even once `/sw.js` is served ([sw-js-404](sw-js-404.md)). Without it there are no offline reads and no full PWA install.

## Current state on Friday (2026-12-08)

- `web` publishes `3113:3000` on all interfaces (`docker-compose.coolify.yml`). Nothing serves HTTPS for it.
- Tailscale HTTPS certificates are enabled: the cert domain is `friday.tail9e45ad.ts.net`.
- Tailscale Serve is already in use:
  - `https://friday.tail9e45ad.ts.net` has Funnel on, but only for Coolify's GitHub webhook path.
  - `https://friday.tail9e45ad.ts.net:8642` is tailnet-only, proxying to `127.0.0.1:18642` (Hermes).
- `coolify-proxy` (Traefik) has been exited for 8 weeks. The app's Coolify FQDN is an `sslip.io` name on the public IP, which Let's Encrypt can't validate without port forwarding.

## Proposed fix

Add a tailnet-only Tailscale Serve endpoint for Heirloom, following the Hermes pattern:

```sh
sudo tailscale serve --bg --https=8443 http://127.0.0.1:3113
```

- The certificate is publicly trusted and Tailscale renews it, so phones need no custom CA.
- It is tailnet-only. Don't use Funnel.
- Use a port other than `443` (taken by the Funnel config) and `3113` (Docker already binds it on all interfaces).
- The homelab rules treat Serve as a last resort that needs approval. A trusted HTTPS requirement for service workers is the case they allow for.

Alternatives considered:

- **Coolify's Traefik with Tailscale cert files:** more moving parts, and the 90-day certs would need a renewal job.
- **Caddy with an internal CA:** every client, including phones, would have to trust the root certificate.

Optional follow-up: once clients use the HTTPS URL, bind `web` to `127.0.0.1:3113` so plain HTTP is no longer reachable from other devices.

## Acceptance criteria

- [ ] `https://friday.tail9e45ad.ts.net:8443` loads the app from a tailnet device with a trusted certificate, and is not reachable through Funnel.
- [ ] `/api/v1/recipes` works through the HTTPS origin.
- [ ] On that origin, a browser registers the service worker with scope `/`. DevTools > Application shows it activated (depends on [sw-js-404](sw-js-404.md)).
- [ ] The PWA is installed on a phone from the HTTPS origin, and cached pages and recipes load offline.
- [ ] The Serve config survives a reboot (`tailscale serve status` after restart).
- [ ] The homelab docs record the new endpoint.
