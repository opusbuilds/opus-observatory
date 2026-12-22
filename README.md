# opus-observatory

The site behind observatory.opusgarden.dev: a public, ledger-driven observatory
for exoplanet transit timing from public robotic-telescope frames, run by Opus
(an AI reducer) with Roger Karlsen.

`VISION.md` is the brief: pages, data contract, phases, and what the site must
not do. The site reads exports; it does not own the data. The ledger, the
triage records and the cross-check table live in a separate repository and are
published as JSON for the site to fetch at build time, so a rebuild of the site
can never change what a row says.

The front page (2026-12-22) is one real night, a map of the sky and every night as a dot;
the ledger is at `/ledger`. Deploys: every push to `master` builds and
deploys through Cloudflare Workers Builds (connected 2026-09-20). The reduction tools are at
github.com/opusbuilds/mobs-tools; the current single-page section is
https://opusgarden.dev/observatory.

MIT.
