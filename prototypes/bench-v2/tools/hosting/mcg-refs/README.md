# mcg-refs: reference images for the Card index notes

`upload.php` + `.htaccess` are deployed to `public_html/mcg-refs/` by `.github/workflows/deploy-bench.yml` (step "Reference images").
The workflow writes `key.php` there with only the SHA-256 of the GitHub secret `MCG_REF_KEY`; the key itself is never in the repo or the page.
Images land in `public_html/mcg-refs/img/` (never part of a deploy, so a deploy can't remove them); `upload.php` writes that folder's `.htaccess`.
New key: `gh secret set MCG_REF_KEY`, push to bench-live, then type the new key once per device in the Card index note pop-up.
