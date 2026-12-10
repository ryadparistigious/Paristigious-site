<?php
/**
 * Paristigious : réception des formulaires sur l'hébergement OVH.
 *
 *  - « demande-sur-mesure » : la demande de devis est envoyée par e-mail à
 *    contact@paristigious.com (réponse directe possible au client).
 *  - « grille-tarifaire » : la grille PDF (../docs/) est envoyée au demandeur,
 *    avec une copie de la demande à contact@paristigious.com.
 *
 * Reçoit du JSON (envoi en JS) ou un formulaire classique (sans JS, renvoi
 * vers la page de remerciement). Protections : champ piège, taille maximale,
 * limite de 6 envois par adresse IP et par 10 minutes, en-têtes nettoyés.
 * Envoi par la fonction mail() d'OVH : l'expéditeur doit être une adresse du
 * domaine hébergé (contact@paristigious.com).
 */
declare(strict_types=1);

// Jamais d'erreur PHP dans la réponse : elle casserait le JSON (elles vont au journal).
ini_set('display_errors', '0');
ini_set('log_errors', '1');

const CONTACT = 'contact@paristigious.com';
const FROM_NAME = 'Paristigious';
const GRILLE_PDF = __DIR__ . '/../docs/paristigious-grille-tarifaire-2026.pdf';
const GRILLE_NAME = 'Grille-tarifaire-Paristigious-2026.pdf';
const MAX_BYTES = 20000;
const RATE_MAX = 6;
const RATE_WINDOW = 600;

header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

$isJson = stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== false;

function reply(int $code, array $body, bool $isJson, string $lang = 'fr'): void
{
    if ($isJson) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
    } elseif ($code < 400) {
        header('Location: ' . ($lang === 'en' ? '/thank-you' : '/fr/merci'), true, 303);
    } else {
        http_response_code($code);
        header('Content-Type: text/plain; charset=utf-8');
        echo $lang === 'en'
            ? "Your request could not be sent. Please email us at " . CONTACT . "."
            : "Votre demande n'a pas pu être envoyée. Écrivez-nous à " . CONTACT . ".";
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['ok' => false], true);
}

$raw = file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
if ($raw === false || strlen($raw) > MAX_BYTES) reply(413, ['ok' => false], $isJson);

$data = $isJson ? json_decode($raw, true) : $_POST;
if (!is_array($data)) reply(400, ['ok' => false], $isJson);

/** Texte d'un champ : chaîne, sans caractères de contrôle, longueur bornée. */
function field(array $d, string $k, int $max = 2000): string
{
    $v = $d[$k] ?? '';
    if (!is_string($v)) return '';
    $v = preg_replace('/[^\P{C}\n\t]/u', '', $v) ?? '';
    // Coupe en caractères (UTF-8) sans dépendre de l'extension mbstring.
    preg_match('/^.{0,' . $max . '}/su', trim($v), $m);
    return $m[0] ?? '';
}
/** Valeur sûre pour un en-tête : jamais de retour à la ligne. */
function oneLine(string $v): string
{
    return trim(str_replace(["\r", "\n"], ' ', $v));
}

$lang = field($data, 'lang', 2) === 'en' ? 'en' : 'fr';
$en = $lang === 'en';

// Champ piège rempli : un robot. On répond comme si tout allait bien.
if (field($data, 'bot-field') !== '') reply(200, ['ok' => true], $isJson, $lang);

// Limite par adresse IP (fichier dans le dossier temporaire du serveur).
$ip = $_SERVER['REMOTE_ADDR'] ?? 'inconnue';
$bucket = sys_get_temp_dir() . '/pt-form-' . hash('sha256', $ip . __FILE__);
$now = time();
$hits = array_filter(
    is_file($bucket) ? (array) json_decode((string) file_get_contents($bucket), true) : [],
    fn($t) => is_int($t) && $t > $now - RATE_WINDOW
);
if (count($hits) >= RATE_MAX) reply(429, ['ok' => false], $isJson, $lang);
$hits[] = $now;
@file_put_contents($bucket, json_encode(array_values($hits)), LOCK_EX);

$from = sprintf('=?UTF-8?B?%s?= <%s>', base64_encode(FROM_NAME), CONTACT);
$subjectOf = fn(string $s) => '=?UTF-8?B?' . base64_encode($s) . '?=';
$send = function (string $to, string $subject, string $body, array $extra = [], ?array $attachment = null) use ($from, $subjectOf): bool {
    $headers = ['From: ' . $from, 'MIME-Version: 1.0', ...$extra];
    if ($attachment) {
        $boundary = 'pt-' . bin2hex(random_bytes(12));
        $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';
        $message = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($body))
            . "--$boundary\r\nContent-Type: application/pdf; name=\"{$attachment['name']}\"\r\n"
            . "Content-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"{$attachment['name']}\"\r\n\r\n"
            . chunk_split(base64_encode($attachment['data']))
            . "--$boundary--";
    } else {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: base64';
        $message = chunk_split(base64_encode($body));
    }
    return mail($to, $subjectOf($subject), $message, implode("\r\n", $headers), '-f' . CONTACT);
};

$form = field($data, 'form-name', 60);
$email = field($data, 'email', 254);
$validEmail = filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
$replyTo = $validEmail ? ['Reply-To: ' . oneLine($email)] : [];

if ($form === 'grille-tarifaire') {
    if (!$validEmail) reply(422, ['ok' => false, 'field' => 'email'], $isJson, $lang);
    $societe = field($data, 'societe', 120);
    $activite = field($data, 'activite', 80);
    $pdf = is_file(GRILLE_PDF) ? file_get_contents(GRILLE_PDF) : false;
    if ($pdf === false) reply(500, ['ok' => false], $isJson, $lang);

    $hello = $societe !== '' ? ($en ? "Hello $societe team," : "Bonjour l’équipe $societe,") : ($en ? 'Hello,' : 'Bonjour,');
    $body = implode("\n\n", $en ? [
        $hello,
        'Please find our business rate card attached.',
        'For a specific request (dates, number of passengers, vehicles), simply reply to this email or send a request on paristigious.com: we will get back to you quickly.',
        "Kind regards,\nParistigious\n+33 6 41 93 78 11 · " . CONTACT,
    ] : [
        $hello,
        'Vous trouverez ci-joint notre grille tarifaire professionnelle.',
        'Pour une demande précise (dates, nombre de passagers, véhicules), répondez simplement à cet e-mail ou faites une demande sur paristigious.com : nous revenons vers vous rapidement.',
        "Bien cordialement,\nParistigious\n+33 6 41 93 78 11 · " . CONTACT,
    ]);
    $ok = $send(oneLine($email), $en ? 'Paristigious rate card' : 'Grille tarifaire Paristigious', $body, ['Reply-To: ' . CONTACT], ['name' => GRILLE_NAME, 'data' => $pdf]);
    // Copie interne : qui a demandé la grille.
    $send(CONTACT, 'Grille tarifaire envoyée : ' . oneLine($societe !== '' ? $societe : $email),
        "Grille tarifaire envoyée automatiquement.\n\nE-mail : $email\nSociété : $societe\nActivité : $activite\nLangue : $lang\nDate : " . date('d/m/Y H:i'),
        $replyTo);
    reply($ok ? 200 : 500, ['ok' => $ok], $isJson, $lang);
}

// Demande de devis (formulaire « demande-sur-mesure »).
$summary = field($data, '_summary', 8000);
if ($summary === '') {
    $lines = [];
    foreach ($data as $k => $v) {
        if (!is_string($v) || $v === '' || in_array($k, ['form-name', 'bot-field', 'lang', '_summary', 'consent'], true)) continue;
        $lines[] = oneLine((string) $k) . ' : ' . field($data, (string) $k);
    }
    $summary = implode("\n", $lines);
}
if (!$validEmail && field($data, 'phone', 40) === '') reply(422, ['ok' => false], $isJson, $lang);
$name = field($data, 'name', 120);
$ok = $send(
    CONTACT,
    'Nouvelle demande' . ($name !== '' ? ' : ' . oneLine($name) : ''),
    "Nouvelle demande reçue sur paristigious.com (" . ($en ? 'anglais' : 'français') . ").\n\n" . $summary . "\n\nDate : " . date('d/m/Y H:i'),
    $replyTo
);
reply($ok ? 200 : 500, ['ok' => $ok], $isJson, $lang);
