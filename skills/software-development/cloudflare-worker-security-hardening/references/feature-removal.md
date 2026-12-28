# Deprecated feature removal: tested <PROJECT> pattern

## Source inventory
Use project-scoped `git grep -n -i -E 'collection|коллекц'` and exclude `node_modules`, vendored `.venv`, generated archives, and old `dist-*` snapshots. Distinguish product identifiers from Python imports such as `collections.abc`.

## D1 migration
```sql
DROP TABLE IF EXISTS collection_designs;
DROP TABLE IF EXISTS collections;
DELETE FROM request_rate_limits WHERE scope = 'collections';
```
Apply with:
```sh
npx wrangler d1 migrations apply <PROJECT> --remote
npx wrangler d1 execute <PROJECT> --remote --command "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('collections','collection_designs');"
```
Expected result: an empty `results` array.

## Release verification
```sh
<PROJECT_DIR>/.venv311/Scripts/python.exe -m unittest discover -s tests -q
(cd cloudflare-worker && npm test -- --run)
node --check web-catalog/app.js
node --check cloudflare-worker/src/index.js
<PROJECT_DIR>/.venv311/Scripts/python.exe web-catalog/build_catalog.py
npx wrangler deploy --dry-run
npx wrangler deploy
npx wrangler pages deploy dist --project-name=<PROJECT> --branch=main
```

For Pages live checks, if local DNS fails, use a Cloudflare IP:
```sh
curl --resolve <PROJECT>.pages.dev:443:104.16.132.229 \
  'https://<PROJECT>.pages.dev/app.js?verify=deprecated-feature-removed'
```
Assert HTTP 200 and no product-specific strings in live `app.js`/`index.html`. The Pages deployment hostname can be checked the same way. Report the Wrangler deployment URL/version independently from the DNS limitation.
