# Catalog search keyboard dismissal

## Validated pattern

In `web-catalog/app.js`, the catalogue search keeps its live `input` handler and adds:

- `keydown`: on `Enter` or `Search`, prevent default and call `event.target.blur()`.
- `search`: call `event.target.blur()` for the native search affordance.

The filter search already used the same `keydown` pattern.

## Verification pattern

From the <PROJECT> project root:

```text
<PROJECT_DIR>/.venv311/Scripts/python.exe -m unittest tests.test_web_catalog -q
<PROJECT_DIR>/.venv311/Scripts/python.exe web-catalog/build_catalog.py
node --check web-catalog/dist/app.js
```

Then deploy the production Pages project from `web-catalog` with the production project/branch, and fetch the production `/app.js` using a cache-busting query. If the host cannot be resolved locally, resolve a Cloudflare A record externally and use `curl --resolve`; inspect the downloaded source for both blur handlers.

## Evidence from the originating implementation

- Focused tests: 2 passed.
- Build output: 134 ideas and 0 master works.
- Generated JavaScript syntax check passed.
- Production asset returned HTTP 200 and contained both catalogue-search dismissal markers.
