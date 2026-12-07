<?php
/* creditrix.it, verifica partita IVA sul VIES della Commissione europea.
   Inoltra solo paese e numero al servizio ufficiale e restituisce la risposta. Non salva nulla e non scrive log. */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$cc = strtoupper(preg_replace('/[^A-Za-z]/', '', $_GET['cc'] ?? 'IT'));
$n = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $_GET['n'] ?? ''));
$eu = ['AT','BE','BG','CY','CZ','DE','DK','EE','EL','ES','FI','FR','HR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK','XI'];
if (!in_array($cc, $eu, true) || strlen($n) < 2 || strlen($n) > 14) { http_response_code(400); echo json_encode(['error' => 'input']); exit; }
$ref = $_SERVER['HTTP_REFERER'] ?? '';
if ($ref !== '' && strpos($ref, 'https://creditrix.it/') !== 0) { http_response_code(403); echo json_encode(['error' => 'origin']); exit; }
$url = 'https://ec.europa.eu/taxation_customs/vies/rest-api/ms/' . $cc . '/vat/' . $n;
$ch = curl_init($url);
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_HTTPHEADER => ['Accept: application/json'], CURLOPT_USERAGENT => 'creditrix.it']);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$j = $body ? json_decode($body, true) : null;
if (!$j || $code >= 500) { http_response_code(502); echo json_encode(['error' => 'vies']); exit; }
$clean = function ($s) { $s = trim((string)$s); return ($s === '---' || $s === '') ? '' : preg_replace('/\s+/', ' ', $s); };
echo json_encode([
  'valid' => !empty($j['isValid']),
  'name' => $clean($j['name'] ?? ''),
  'address' => $clean($j['address'] ?? ''),
  'date' => substr((string)($j['requestDate'] ?? ''), 0, 10),
  'userError' => $j['userError'] ?? ''
], JSON_UNESCAPED_UNICODE);
