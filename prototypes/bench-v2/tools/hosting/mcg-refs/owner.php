<?php
/* MOSJES Bench v2: who may use upload.php (Gandalf, 25 Dec 2026: no upload key, his game login does it).
   The page sends the Firebase login of whoever is signed in. This asks Firestore, with that login, for allowlist/{their email}:
   Google checks the login itself (signature, project, not expired), and firestore.rules let you read only your own entry.
   So an answer of 200 means: a real login of an account on the admin list. Nothing secret is kept on this server. */
declare(strict_types=1);

const OWNER_PROJECT = 'mosjes-bench';

/* GET $url with the login; the HTTP status, 0 when Google can't be reached. */
function owner_ask(string $url, string $login): int {
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $login], CURLOPT_RETURNTRANSFER => true,
      CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 10, CURLOPT_FOLLOWLOCATION => false]);
    return curl_exec($c) === false ? 0 : (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
  }
  $r = @file_get_contents($url, false, stream_context_create(['http' => ['header' => 'Authorization: Bearer ' . $login,
    'timeout' => 10, 'ignore_errors' => true, 'follow_location' => 0]]));
  return $r !== false && preg_match('~^HTTP/\S+ (\d{3})~', $http_response_header[0] ?? '', $m) ? (int) $m[1] : 0;
}

/* 200 = the owner, 403 = not allowed, 503 = could not be checked now. $ask: tests give their own. */
function owner_check(string $login, ?callable $ask = null): int {
  if (strlen($login) > 4096 || !preg_match('/\A[\w-]+\.([\w-]+)\.[\w-]+\z/', $login, $m)) return 403;
  $c = json_decode((string) base64_decode(strtr($m[1], '-_', '+/')), true);
  if (!is_array($c) || ($c['aud'] ?? null) !== OWNER_PROJECT || ($c['iss'] ?? null) !== 'https://securetoken.google.com/' . OWNER_PROJECT) return 403;
  $email = $c['email'] ?? null;
  if (!is_string($email) || $email === '' || ($c['email_verified'] ?? null) !== true) return 403;
  $url = 'https://firestore.googleapis.com/v1/projects/' . OWNER_PROJECT . '/databases/(default)/documents/allowlist/' . rawurlencode(strtolower($email));
  $s = ($ask ?? 'owner_ask')($url, $login);
  if ($s === 200) return 200;
  return in_array($s, [400, 401, 403, 404], true) ? 403 : 503;
}
