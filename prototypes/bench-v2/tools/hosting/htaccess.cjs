// The .htaccess files on eightytwenty.nl. Always 302 and no-store, never 301: a browser remembers a 301, and then going back
// to the old address would not reach everybody. ?… goes along by itself, the browser keeps #….
'use strict';

/* Check for a newer file on every visit (Gandalf, 5 Dec 2026). */
const FRESH = '<IfModule mod_headers.c>\n' +
  '  <FilesMatch "\\.(html|js|mjs|css|json|webmanifest)$">\n    Header set Cache-Control "no-cache"\n  </FilesMatch>\n</IfModule>\n' +
  '<IfModule mod_mime.c>\n  AddType application/manifest+json .webmanifest\n</IfModule>\n';
const NO_STORE = '<IfModule mod_headers.c>\n  Header always set Cache-Control "no-store"\n</IfModule>\n';
const rules = (lines) => 'RewriteEngine On\n' + lines.join('\n') + '\n';

module.exports = {
  /* The game's folder: /MCG/index.html shows as /MCG/ (only when somebody asked for it by name). */
  game: () => FRESH + rules([
    'RewriteCond %{THE_REQUEST} \\s/MCG/index\\.html[?\\s]',
    'RewriteRule ^index\\.html$ /MCG/ [R=302,L]']),
  /* The old folder while it still serves the game. */
  old: () => FRESH,
  /* The old folder once it forwards. sw.js stays: browsers refuse a service worker that is forwarded. */
  oldForward: () => NO_STORE + rules([
    'RewriteRule ^prototypes/bench-v2/sw\\.js$ - [L]',
    'RewriteRule ^prototypes/bench-v2/?$ /MCG/ [R=302,L]',
    'RewriteRule ^prototypes/bench-v2/index\\.html$ /MCG/ [R=302,L]',
    'RewriteRule ^prototypes/bench-v2/(.+)$ /MCG/$1 [R=302,L]',
    'RewriteRule ^(?:index\\.html)?$ /MCG/ [R=302,L]',
    'RewriteRule ^(assets/.+)$ /MCG/$1 [R=302,L]']),
  /* /MCG/ once it only hands over (22 Dec 2026): its own small files, every page address shows index.html (move.js takes
     the path along), anything else (pictures, scripts an old tab still asks for) goes on to mosjes.nl. */
  handOver: () => NO_STORE + rules([
    'RewriteRule ^(?:index\\.html|js/move/[^/]+\\.js|version\\.json|sw\\.js|robots\\.txt)?$ - [L]',
    'RewriteRule ^(?:[^.]*|.+\\.html)$ index.html [L]',
    'RewriteRule ^(.+)$ https://mosjes.nl/$1 [R=302,L]']),
  /* /mcg/ and /Mcg/. */
  otherCase: () => NO_STORE + rules(['RewriteRule ^(.*)$ /MCG/$1 [R=302,L]']),
  /* mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md): one site only, so www and http:// go to https://mosjes.nl (a browser keeps
     sign-in and settings per site), and /index.html shows as /. Needs the SSL certificate first (step 1 of the plan). */
  site: () => FRESH + rules([
    'RewriteCond %{HTTP_HOST} ^www\\. [NC]',
    'RewriteRule ^(.*)$ https://mosjes.nl/$1 [R=302,L]',
    'RewriteCond %{HTTPS} !=on',
    'RewriteRule ^(.*)$ https://mosjes.nl/$1 [R=302,L]',
    'RewriteCond %{THE_REQUEST} \\s/index\\.html[?\\s]',
    'RewriteRule ^index\\.html$ / [R=302,L]'])
};
