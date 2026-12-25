# mcg-refs: reference images for the Card index notes

`upload.php`, `owner.php` and `.htaccess` are deployed to `public_html/mcg-refs/` by `.github/workflows/deploy-bench.yml` (step "Reference images").
Who may use it: a signed-in account on the admin list (`allowlist` in Firestore). `owner.php` lets Google check the game login on every request.
There is no upload key any more (25 Dec 2026); the GitHub secret `MCG_REF_KEY` is not used and may be deleted.
Images land in `public_html/mcg-refs/img/` (never part of a deploy, so a deploy can't remove them); `upload.php` writes that folder's `.htaccess`.
Tests: `tests/proto-bench-v2/card-refs-owner.test.ts` and `card-refs.spec.js`.
