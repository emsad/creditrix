<?php
/* creditrix.it, tassi di cambio di riferimento della BCE (API dati ufficiale).
   Scarica i tassi al massimo ogni 3 ore e li tiene in cache. Non riceve dati dagli utenti. */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=1800');
header('X-Robots-Tag: noindex');
$cache = sys_get_temp_dir() . '/creditrix-bce.json';
if (is_file($cache) && time() - filemtime($cache) < 10800) { readfile($cache); exit; }
$ch = curl_init('https://data-api.ecb.europa.eu/service/data/EXR/D..EUR.SP00.A?lastNObservations=1&format=jsondata');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_USERAGENT => 'creditrix.it']);
$body = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$why = 'api ' . $code . ' ' . curl_error($ch);
curl_close($ch);
$out = null;
$j = ($body && $code === 200) ? json_decode($body, true) : null;
if ($j && isset($j['structure']['dimensions']['series'][1]['values'], $j['structure']['dimensions']['observation'][0]['values'], $j['dataSets'][0]['series'])) {
  $cur = $j['structure']['dimensions']['series'][1]['values'];
  $obs = $j['structure']['dimensions']['observation'][0]['values'];
  $rows = []; $max = '';
  foreach ($j['dataSets'][0]['series'] as $key => $s) {
    $p = explode(':', $key); $c = $cur[(int)$p[1]]['id'] ?? '';
    foreach (($s['observations'] ?? []) as $k => $o) {
      $d = $obs[(int)$k]['id'] ?? ''; $v = $o[0] ?? null;
      if ($c && $d && is_numeric($v)) { $rows[] = [$c, $d, (float)$v]; if ($d > $max) $max = $d; }
    }
  }
  $rates = [];
  foreach ($rows as $r) if ($r[1] === $max) $rates[$r[0]] = $r[2];
  if (count($rates) > 10) { ksort($rates); $out = json_encode(['date' => $max, 'base' => 'EUR', 'rates' => $rates]); @file_put_contents($cache, $out, LOCK_EX); }
}
if (!$out) {
  $ch = curl_init('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_USERAGENT => 'creditrix.it']);
  $xml = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); $why .= ' / xml ' . $code . ' ' . curl_error($ch); curl_close($ch);
  if ($xml && $code === 200 && preg_match("/time=['\"](\d{4}-\d{2}-\d{2})['\"]/", $xml, $d) && preg_match_all("/currency=['\"]([A-Z]{3})['\"]\s+rate=['\"]([0-9.]+)['\"]/", $xml, $m)) {
    $rates = [];
    foreach ($m[1] as $i => $c) $rates[$c] = (float)$m[2][$i];
    ksort($rates); $out = json_encode(['date' => $d[1], 'base' => 'EUR', 'rates' => $rates]); @file_put_contents($cache, $out, LOCK_EX);
  }
}
if (!$out && is_file($cache)) { readfile($cache); exit; }
if (!$out) { header('Cache-Control: no-store'); http_response_code(502); echo json_encode(['error' => 'bce', 'why' => $why]); exit; }
echo $out;
