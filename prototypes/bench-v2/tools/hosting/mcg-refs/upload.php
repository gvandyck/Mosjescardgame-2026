<?php
/* MOSJES Bench v2: reference images for the Card index notes (Gandalf, 20 Dec 2026). Lives at eightytwenty.nl/mcg-refs/upload.php.
   Only the owner can use it: every request needs the upload key; key.php (written at deploy from the GitHub secret MCG_REF_KEY)
   holds only its SHA-256. Images only (JPEG, PNG, WebP, sniffed from the bytes), at most 8 MB, re-saved when GD is there,
   random names, in img/ where nothing runs and nothing is listed (img/.htaccess, written here).
   POST key + action: upload (file "image") · delete (name) · list · info. Answers JSON. Deploy: .github/workflows/deploy-bench.yml. */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL = 2 * 1024 * 1024 * 1024;
const MAX_SIDE = 12000;
const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const NAME = '/^[a-f0-9]{32}\.(jpg|png|webp)$/';

function out(int $code, array $body): void { http_response_code($code); echo json_encode($body); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['error' => 'POST only']);
$hash = @include __DIR__ . '/key.php';
$key = isset($_POST['key']) && is_string($_POST['key']) ? $_POST['key'] : '';
if (!is_string($hash) || strlen($hash) !== 64 || $key === '' || !hash_equals($hash, hash('sha256', $key))) {
  usleep(400000);   // slows guessing
  out(403, ['error' => 'wrong key']);
}

$dir = __DIR__ . '/img';
if (!is_dir($dir) && !mkdir($dir, 0755)) out(500, ['error' => 'no image folder']);
$guard = $dir . '/.htaccess';
$rules = "# Written by ../upload.php: nothing runs here, nothing is listed, only its own image files are served.\n" .
  "Options -Indexes -ExecCGI\n" .
  "RemoveHandler .php .phtml .phar .php3 .php4 .php5 .php7 .php8 .pl .py .cgi .sh\n" .
  "RemoveType .php .phtml .phar\n" .
  "<FilesMatch \".\">\n  Require all denied\n</FilesMatch>\n" .
  "<FilesMatch \"^[a-f0-9]{32}\\.(jpg|png|webp)$\">\n  Require all granted\n</FilesMatch>\n" .
  "<IfModule mod_headers.c>\n  Header set X-Content-Type-Options nosniff\n  Header set Content-Security-Policy \"default-src 'none'\"\n</IfModule>\n";
if (!is_file($guard) || file_get_contents($guard) !== $rules) file_put_contents($guard, $rules);

$names = function () use ($dir): array { return array_values(array_filter(scandir($dir) ?: [], fn($f) => preg_match(NAME, $f))); };
$action = isset($_POST['action']) && is_string($_POST['action']) ? $_POST['action'] : 'upload';

if ($action === 'info') {
  out(200, ['gd' => extension_loaded('gd'), 'webp' => function_exists('imagewebp'), 'upload_max_filesize' => ini_get('upload_max_filesize'),
    'post_max_size' => ini_get('post_max_size'), 'php' => PHP_VERSION, 'count' => count($names())]);
}
if ($action === 'list') out(200, ['images' => $names()]);
if ($action === 'delete') {
  $n = isset($_POST['name']) && is_string($_POST['name']) ? $_POST['name'] : '';
  if (!preg_match(NAME, $n)) out(400, ['error' => 'bad name']);
  $f = $dir . '/' . $n;
  out(200, ['deleted' => is_file($f) && unlink($f)]);
}
if ($action !== 'upload') out(400, ['error' => 'unknown action']);

$up = $_FILES['image'] ?? null;
if (!is_array($up) || !is_int($up['error'] ?? null)) out(400, ['error' => 'no image']);
if ($up['error'] === UPLOAD_ERR_INI_SIZE || $up['error'] === UPLOAD_ERR_FORM_SIZE) out(413, ['error' => 'too big']);
if ($up['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($up['tmp_name'])) out(400, ['error' => 'upload failed']);
if ($up['size'] > MAX_BYTES) out(413, ['error' => 'too big (8 MB at most)']);
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($up['tmp_name']);
$size = @getimagesize($up['tmp_name']);
if (!isset(TYPES[$mime]) || !$size || $size['mime'] !== $mime) out(415, ['error' => 'not a JPEG, PNG or WebP image']);
if ($size[0] < 1 || $size[1] < 1 || $size[0] > MAX_SIDE || $size[1] > MAX_SIDE) out(415, ['error' => 'image too large']);
$total = 0;
foreach ($names() as $f) $total += filesize($dir . '/' . $f);
if ($total + $up['size'] > MAX_TOTAL) out(507, ['error' => 'the image folder is full']);

$ext = TYPES[$mime];
$name = bin2hex(random_bytes(16)) . '.' . $ext;
$dest = $dir . '/' . $name;
$saved = false;
if (extension_loaded('gd')) {   // re-save: drops hidden data and anything that is not the picture
  $img = @imagecreatefromstring((string) file_get_contents($up['tmp_name']));
  if (!$img) out(415, ['error' => 'not a readable image']);
  if ($ext === 'jpg') $saved = imagejpeg($img, $dest, 90);
  elseif ($ext === 'png') { imagesavealpha($img, true); $saved = imagepng($img, $dest, 6); }
  elseif (function_exists('imagewebp')) { imagesavealpha($img, true); $saved = imagewebp($img, $dest, 90); }
  imagedestroy($img);
}
if (!$saved && !is_file($dest)) $saved = move_uploaded_file($up['tmp_name'], $dest);
if (!$saved) out(500, ['error' => 'could not save']);
chmod($dest, 0644);
out(200, ['name' => $name, 'path' => '/mcg-refs/img/' . $name]);
