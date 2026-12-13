<?php
declare(strict_types=1);

/**
 * QQCorporation — Static-Hosting Lead Receiver (152-FZ compliant local RF storage)
 * Drop this site onto any PHP hosting (Timeweb, Beget, REG.RU, VPS) and fill in
 * $TG_BOT_TOKEN + $TG_CHAT_ID (or $MAIL_TO) below to receive leads immediately.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed']);
    exit;
}

// === CONFIGURATION (prefer optional gitignored storage/secrets.php or server env vars) ===
$localSecrets = __DIR__ . '/storage/secrets.php';
$sec = is_file($localSecrets) ? (require $localSecrets) : [];
if (!is_array($sec)) {
    $sec = [];
}
$TG_BOT_TOKEN  = (string)(getenv('QQ_TG_BOT_TOKEN') ?: ($sec['tg_bot_token'] ?? ''));
$TG_CHAT_ID    = (string)(getenv('QQ_TG_CHAT_ID')   ?: ($sec['tg_chat_id']   ?? ''));
$MAIL_TO       = (string)(getenv('QQ_MAIL_TO')      ?: ($sec['mail_to']      ?? ''));
$RATE_MAX      = 5;    // max requests per window per hashed IP
$RATE_WINDOW_S = 3600; // 1 hour sliding window

// Basic same-origin guard against cross-site form spam
$serverHost = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
$serverHost = preg_replace('/:\d+$/', '', $serverHost);
foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $hdr) {
    if (!empty($_SERVER[$hdr]) && $serverHost !== '') {
        $reqHost = strtolower((string)(parse_url((string)$_SERVER[$hdr], PHP_URL_HOST) ?: ''));
        if ($reqHost !== '' && $reqHost !== $serverHost) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'error' => 'forbidden_origin']);
            exit;
        }
    }
}

$storageDir = __DIR__ . '/storage';
if (!is_dir($storageDir)) {
    @mkdir($storageDir, 0750, true);
}

$ipHash = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'));

// File-based sliding-window IP rate limiting (atomic flock)
$rateFile = $storageDir . '/ratelimit.json';
$rfp = @fopen($rateFile, 'c+');
if ($rfp !== false) {
    if (flock($rfp, LOCK_EX)) {
        $rawRates = stream_get_contents($rfp);
        $rates = json_decode($rawRates ?: '{}', true);
        if (!is_array($rates)) {
            $rates = [];
        }
        $now = time();
        $cutoff = $now - $RATE_WINDOW_S;
        foreach ($rates as $k => $stamps) {
            if (!is_array($stamps)) {
                unset($rates[$k]);
                continue;
            }
            $fresh = array_values(array_filter($stamps, static fn($ts) => is_int($ts) && $ts > $cutoff));
            if (count($fresh) === 0) {
                unset($rates[$k]);
            } else {
                $rates[$k] = $fresh;
            }
        }
        $clientHits = $rates[$ipHash] ?? [];
        if (count($clientHits) >= $RATE_MAX) {
            $retryAfter = max(60, ($clientHits[0] + $RATE_WINDOW_S) - $now);
            flock($rfp, LOCK_UN);
            fclose($rfp);
            header('Retry-After: ' . $retryAfter);
            http_response_code(429);
            echo json_encode(['ok' => false, 'error' => 'rate_limited', 'retry_after' => $retryAfter]);
            exit;
        }
        $clientHits[] = $now;
        $rates[$ipHash] = $clientHits;
        rewind($rfp);
        ftruncate($rfp, 0);
        fwrite($rfp, json_encode($rates));
        fflush($rfp);
        flock($rfp, LOCK_UN);
    }
    fclose($rfp);
}

// Read & parse JSON payload (cap at 16 KB)
$raw = file_get_contents('php://input', false, null, 0, 16384);
$data = json_decode($raw ?: '', true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'invalid_json']);
    exit;
}

// Anti-spam honeypot check
if (!empty($data['website'])) {
    http_response_code(200);
    echo json_encode(['ok' => true, 'ticket' => '#QQ-0000']);
    exit;
}

$scope   = trim((string)($data['scope'] ?? 'website'));
$name    = trim((string)($data['name'] ?? ''));
$contact = trim((string)($data['contact'] ?? ''));
$message = trim((string)($data['message'] ?? ''));
$consent = !empty($data['consent']);

$allowedScopes = ['website', 'webapp', 'design', 'other'];
if (!in_array($scope, $allowedScopes, true)) {
    $scope = 'other';
}

if (!$consent) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'consent_required']);
    exit;
}

if ($name === '' || mb_strlen($name) > 100 ||
    $contact === '' || mb_strlen($contact) > 120 ||
    $message === '' || mb_strlen($message) > 1500) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'validation_failed']);
    exit;
}

$ticket = '#QQ-' . date('md') . '-' . str_pad((string)random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
$entry = [
    'ticket'     => $ticket,
    'created_at' => gmdate('c'),
    'scope'      => $scope,
    'name'       => $name,
    'contact'    => $contact,
    'message'    => $message,
    'consent'    => true,
    'ip_hash'    => $ipHash
];

// 1. Store lead locally on your hosting server (stays inside RF if hosted in RF)
$logFile = $storageDir . '/leads.jsonl';
$saved = @file_put_contents(
    $logFile,
    json_encode($entry, JSON_UNESCAPED_UNICODE) . PHP_EOL,
    FILE_APPEND | LOCK_EX
) !== false;

// 2. Optional Telegram Bot notification
$tgSent = false;
if ($TG_BOT_TOKEN !== '' && $TG_CHAT_ID !== '' && function_exists('curl_init')) {
    $text = "Новая заявка {$ticket}\n"
          . "Тип: {$scope}\n"
          . "Имя: {$name}\n"
          . "Контакт: {$contact}\n"
          . "Задача:\n{$message}";

    $ch = curl_init("https://api.telegram.org/bot{$TG_BOT_TOKEN}/sendMessage");
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 6,
        CURLOPT_POSTFIELDS     => [
            'chat_id' => $TG_CHAT_ID,
            'text'    => $text
        ]
    ]);
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $tgSent = ($res !== false && $code >= 200 && $code < 300);
}

// 3. Optional Email fallback
$mailSent = false;
if ($MAIL_TO !== '') {
    $subject = '=?UTF-8?B?' . base64_encode("QQCorporation: заявка {$ticket}") . '?=';
    $body = "Заявка {$ticket}\nТип: {$scope}\nИмя: {$name}\nКонтакт: {$contact}\n\n{$message}\n";
    $headers = "Content-Type: text/plain; charset=UTF-8\r\n";
    $mailSent = @mail($MAIL_TO, $subject, $body, $headers);
}

$alertConfigured = ($TG_BOT_TOKEN !== '' && $TG_CHAT_ID !== '') || $MAIL_TO !== '';
$alertDelivered = $tgSent || $mailSent;

if (!$saved && !$alertDelivered) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'delivery_failed']);
    exit;
}

echo json_encode([
    'ok'        => true,
    'ticket'    => $ticket,
    'delivered' => [
        'storage'          => $saved,
        'telegram'         => $tgSent,
        'mail'             => $mailSent,
        'alert_configured' => $alertConfigured
    ]
], JSON_UNESCAPED_UNICODE);
