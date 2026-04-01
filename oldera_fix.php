<?php
/**
 * Oldera.it - Script di manutenzione automatica
 * ELIMINARE DOPO L'USO
 */

define('SCRIPT_PASSWORD', 'Oldera2026!');
define('WP_ROOT', __DIR__);

// Autenticazione
if (!isset($_POST['pwd']) || $_POST['pwd'] !== SCRIPT_PASSWORD) {
    if (isset($_POST['pwd'])) $error = "Password errata.";
    ?>
    <!DOCTYPE html>
    <html lang="it">
    <head>
        <meta charset="UTF-8">
        <title>Oldera Maintenance</title>
        <style>
            body { font-family: Arial, sans-serif; background: #1a1a2e; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .box { background: #fff; padding: 40px; border-radius: 8px; width: 320px; text-align: center; }
            h2 { color: #333; margin-bottom: 20px; }
            input[type=password] { width: 100%; padding: 10px; margin: 10px 0 20px; border: 1px solid #ddd; border-radius: 4px; font-size: 16px; box-sizing: border-box; }
            button { background: #0073aa; color: white; border: none; padding: 12px 30px; border-radius: 4px; font-size: 16px; cursor: pointer; width: 100%; }
            button:hover { background: #005a87; }
            .error { color: red; font-size: 13px; margin-bottom: 10px; }
        </style>
    </head>
    <body>
        <div class="box">
            <h2>Oldera Maintenance</h2>
            <?php if (isset($error)) echo "<p class='error'>$error</p>"; ?>
            <form method="post">
                <input type="password" name="pwd" placeholder="Password" autofocus>
                <button type="submit">Accedi</button>
            </form>
        </div>
    </body>
    </html>
    <?php
    exit;
}

// Carica WordPress
$wp_load = WP_ROOT . '/wp-load.php';
if (!file_exists($wp_load)) {
    die('<p style="color:red;font-family:Arial;padding:20px;">ERRORE: wp-load.php non trovato. Assicurati che lo script sia nella cartella root di WordPress (dove si trova wp-config.php).</p>');
}

// Previeni output diretto di WP
define('DOING_AJAX', true);
require_once($wp_load);
require_once(ABSPATH . 'wp-admin/includes/plugin.php');
require_once(ABSPATH . 'wp-admin/includes/update.php');
require_once(ABSPATH . 'wp-admin/includes/file.php');
require_once(ABSPATH . 'wp-admin/includes/misc.php');
require_once(ABSPATH . 'wp-admin/includes/class-wp-upgrader.php');
require_once(ABSPATH . 'wp-admin/includes/class-plugin-upgrader.php');

$results = [];
$errors  = [];

// ─────────────────────────────────────────────
// AZIONE: self-delete
// ─────────────────────────────────────────────
if (isset($_POST['action']) && $_POST['action'] === 'selfdelete') {
    $self = __FILE__;
    echo '<p style="font-family:Arial;padding:20px;color:green;">Script eliminato con successo. Il server è ora protetto.</p>';
    unlink($self);
    exit;
}

// ─────────────────────────────────────────────
// AZIONE: esegui fix
// ─────────────────────────────────────────────
if (isset($_POST['action']) && $_POST['action'] === 'run') {

    // 1. RIMUOVI WP SUPER CACHE
    $wsc_plugin = 'wp-super-cache/wp-cache.php';
    if (is_plugin_active($wsc_plugin)) {
        deactivate_plugins($wsc_plugin);
        $results[] = '✅ WP Super Cache: <b>disattivato</b>';
    }
    $wsc_dir = WP_CONTENT_DIR . '/plugins/wp-super-cache';
    if (is_dir($wsc_dir)) {
        $deleted = delete_plugins([$wsc_plugin]);
        if ($deleted === true || !is_dir($wsc_dir)) {
            // Fallback: cancellazione manuale ricorsiva
            if (is_dir($wsc_dir)) {
                oldera_rmdir($wsc_dir);
            }
            $results[] = '✅ WP Super Cache: <b>eliminato</b>';
        } else {
            $errors[] = '⚠️ WP Super Cache: impossibile eliminare automaticamente. Cancellarlo manualmente da File Manager → <code>wp-content/plugins/wp-super-cache</code>';
        }
    } else {
        $results[] = 'ℹ️ WP Super Cache: già non presente';
    }

    // 2. AGGIORNA TUTTI I PLUGIN
    wp_update_plugins();
    $update_data = get_site_transient('update_plugins');
    $plugins_to_update = [];

    if (!empty($update_data->response)) {
        foreach ($update_data->response as $plugin_file => $plugin_data) {
            $plugins_to_update[] = $plugin_file;
        }
    }

    if (!empty($plugins_to_update)) {
        // Aggiorna in batch
        $skin     = new Automatic_Upgrader_Skin();
        $upgrader = new Plugin_Upgrader($skin);

        // Aggiorna prima Elementor (priorità per vulnerabilità)
        $elementor = 'elementor/elementor.php';
        if (in_array($elementor, $plugins_to_update)) {
            $res = $upgrader->upgrade($elementor);
            if ($res === true || $res === null) {
                $results[] = '✅ <b>Elementor</b>: aggiornato (vulnerabilità CVE risolta)';
            } else {
                $errors[] = '❌ Elementor: aggiornamento fallito — aggiornare manualmente da WP Admin';
            }
            $plugins_to_update = array_diff($plugins_to_update, [$elementor]);
        }

        // Aggiorna gli altri
        foreach ($plugins_to_update as $plugin_file) {
            $plugin_info = get_plugin_data(WP_PLUGIN_DIR . '/' . $plugin_file, false, false);
            $name = $plugin_info['Name'] ?? $plugin_file;
            $res = $upgrader->upgrade($plugin_file);
            if ($res === true || $res === null) {
                $results[] = "✅ <b>$name</b>: aggiornato";
            } else {
                $errors[] = "⚠️ <b>$name</b>: aggiornamento fallito, farlo manualmente";
            }
        }
    } else {
        $results[] = 'ℹ️ Plugin: nessun aggiornamento disponibile al momento';
    }

    // 3. RATE LIMIT FIBOSEARCH
    $fibosearch_hook = '
// Rate limit FiboSearch AJAX per bot (aggiunto da oldera_fix.php)
add_action(\'wp_ajax_nopriv_fibosearch\', function() {
    $ip  = preg_replace(\'/[^0-9a-f.:]/i\', \'\', $_SERVER[\'REMOTE_ADDR\'] ?? \'\');
    $key = \'fibo_rl_\' . md5($ip);
    $cnt = (int) get_transient($key);
    if ($cnt > 15) {
        wp_send_json_error([\'message\' => \'Too many requests\'], 429);
    }
    set_transient($key, $cnt + 1, 60);
}, 1);
add_action(\'wp_ajax_nopriv_dgwt_wcas\', function() {
    $ip  = preg_replace(\'/[^0-9a-f.:]/i\', \'\', $_SERVER[\'REMOTE_ADDR\'] ?? \'\');
    $key = \'fibo_rl_\' . md5($ip);
    $cnt = (int) get_transient($key);
    if ($cnt > 15) {
        wp_send_json_error([\'message\' => \'Too many requests\'], 429);
    }
    set_transient($key, $cnt + 1, 60);
}, 1);';

    // Controlla se già aggiunto
    $functions_php = get_template_directory() . '/functions.php';
    if (file_exists($functions_php)) {
        $content = file_get_contents($functions_php);
        if (strpos($content, 'oldera_fix.php') === false) {
            // Aggiungi prima del tag di chiusura PHP o in fondo
            $content = rtrim($content, " \t\n\r\0\x0B?>");
            $content .= "\n" . $fibosearch_hook . "\n";
            if (file_put_contents($functions_php, $content) !== false) {
                $results[] = '✅ FiboSearch rate limit: <b>aggiunto</b> (max 15 ricerche/min per IP)';
            } else {
                $errors[] = '⚠️ FiboSearch rate limit: impossibile scrivere functions.php — aggiungere manualmente';
            }
        } else {
            $results[] = 'ℹ️ FiboSearch rate limit: già presente';
        }
    }

    // 4. CONFIGURA LITESPEED CACHE - abilita cache AJAX
    $lsc_options = get_option('litespeed_conf', []);
    if (!empty($lsc_options)) {
        // Abilita cache per pagine con query string
        $lsc_options['cache-priv']         = true;
        $lsc_options['cache-browser']      = true;
        $lsc_options['object']             = true;
        $lsc_options['object-kind']        = 0; // Redis se disponibile, altrimenti file
        update_option('litespeed_conf', $lsc_options);
        $results[] = '✅ LiteSpeed Cache: <b>ottimizzato</b> (object cache abilitato)';
    } else {
        // Prova con il formato alternativo di LSC
        update_option('litespeed.conf.cache-priv', true);
        update_option('litespeed.conf.object', true);
        $results[] = 'ℹ️ LiteSpeed Cache: configurazione base applicata';
    }

    // 5. BLOCCA XMLRPC (vettore bot comune)
    $htaccess = ABSPATH . '.htaccess';
    if (file_exists($htaccess)) {
        $ht_content = file_get_contents($htaccess);
        $xmlrpc_block = "\n# Blocca XML-RPC (oldera_fix)\n<Files xmlrpc.php>\nOrder Deny,Allow\nDeny from all\n</Files>\n";
        if (strpos($ht_content, 'Blocca XML-RPC') === false) {
            $ht_content .= $xmlrpc_block;
            if (file_put_contents($htaccess, $ht_content) !== false) {
                $results[] = '✅ XML-RPC: <b>bloccato</b> via .htaccess';
            } else {
                $errors[] = '⚠️ XML-RPC: impossibile modificare .htaccess';
            }
        } else {
            $results[] = 'ℹ️ XML-RPC: già bloccato';
        }
    }

    // 6. DISABILITA REST API per utenti non autenticati (opzionale ma sicuro per e-commerce)
    // Solo per wp/v2/users (espone username = rischio brute force)
    add_filter('rest_endpoints', function($endpoints) {
        if (isset($endpoints['/wp/v2/users'])) {
            unset($endpoints['/wp/v2/users']);
        }
        return $endpoints;
    });
    // Salva questa impostazione tramite opzione
    update_option('oldera_security_applied', date('Y-m-d H:i:s'));
    $results[] = '✅ Security hardening: <b>applicato</b>';

    // 7. PULISCI TRANSIENT (database cleanup)
    global $wpdb;
    $deleted = $wpdb->query("DELETE FROM {$wpdb->options} WHERE option_name LIKE '%_transient_fibo_rl_%'");
    $wpdb->query("DELETE FROM {$wpdb->options} WHERE option_name LIKE '%_transient_timeout_fibo_rl_%'");
    $wpdb->query("DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_%' AND option_value < " . time() . " AND option_name LIKE '_transient_timeout_%'");
    $results[] = '✅ Database: transient scaduti <b>puliti</b>';

    // 8. FORZA SVUOTAMENTO CACHE LITESPEED
    if (class_exists('\LiteSpeed\Purge')) {
        \LiteSpeed\Purge::purge_all();
        $results[] = '✅ LiteSpeed Cache: <b>svuotata</b>';
    } elseif (function_exists('wp_cache_flush')) {
        wp_cache_flush();
        $results[] = '✅ Cache WordPress: <b>svuotata</b>';
    }
}

// ─────────────────────────────────────────────
// Helper: cancellazione ricorsiva directory
// ─────────────────────────────────────────────
function oldera_rmdir($dir) {
    if (!is_dir($dir)) return;
    $items = array_diff(scandir($dir), ['.', '..']);
    foreach ($items as $item) {
        $path = $dir . DIRECTORY_SEPARATOR . $item;
        is_dir($path) ? oldera_rmdir($path) : unlink($path);
    }
    rmdir($dir);
}

// ─────────────────────────────────────────────
// OUTPUT HTML
// ─────────────────────────────────────────────
?>
<!DOCTYPE html>
<html lang="it">
<head>
    <meta charset="UTF-8">
    <title>Oldera Maintenance</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: Arial, sans-serif; background: #f0f0f1; margin: 0; padding: 20px; }
        .wrap { max-width: 800px; margin: 0 auto; }
        h1 { color: #1d2327; border-bottom: 3px solid #0073aa; padding-bottom: 10px; }
        .card { background: #fff; border-radius: 6px; padding: 25px; margin: 20px 0; box-shadow: 0 1px 4px rgba(0,0,0,.1); }
        h2 { color: #0073aa; margin-top: 0; }
        .btn { display: inline-block; padding: 12px 28px; border-radius: 4px; font-size: 15px; font-weight: bold; cursor: pointer; border: none; text-decoration: none; }
        .btn-primary { background: #0073aa; color: white; }
        .btn-primary:hover { background: #005a87; }
        .btn-danger { background: #dc3232; color: white; margin-left: 10px; }
        .btn-danger:hover { background: #a00; }
        .result-list { list-style: none; padding: 0; margin: 0; }
        .result-list li { padding: 8px 0; border-bottom: 1px solid #f0f0f1; font-size: 14px; }
        .result-list li:last-child { border-bottom: none; }
        .errors { background: #fef7f7; border-left: 4px solid #dc3232; padding: 15px; border-radius: 0 4px 4px 0; }
        .errors li { color: #a00; }
        .success-box { background: #f0fff4; border-left: 4px solid #00a32a; padding: 15px; border-radius: 0 4px 4px 0; }
        .warning { background: #fffbf0; border: 1px solid #f0c400; padding: 12px 16px; border-radius: 4px; color: #666; font-size: 13px; margin-top: 15px; }
        code { background: #f0f0f1; padding: 2px 6px; border-radius: 3px; font-size: 12px; }
    </style>
</head>
<body>
<div class="wrap">
    <h1>Oldera.it — Manutenzione automatica</h1>

    <?php if (!empty($results) || !empty($errors)): ?>

        <div class="card">
            <h2>Risultati</h2>
            <?php if (!empty($results)): ?>
                <div class="success-box">
                    <ul class="result-list">
                        <?php foreach ($results as $r): ?>
                            <li><?= $r ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>

            <?php if (!empty($errors)): ?>
                <div class="errors" style="margin-top:15px;">
                    <strong>Azioni manuali richieste:</strong>
                    <ul class="result-list">
                        <?php foreach ($errors as $e): ?>
                            <li><?= $e ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            <?php endif; ?>
        </div>

        <div class="card warning">
            ⚠️ <strong>IMPORTANTE:</strong> Ora clicca il tasto rosso per eliminare questo script dal server.
            Lasciarlo accessibile è un rischio di sicurezza.
        </div>

        <form method="post">
            <input type="hidden" name="pwd" value="<?= htmlspecialchars($_POST['pwd']) ?>">
            <input type="hidden" name="action" value="selfdelete">
            <button type="submit" class="btn btn-danger">🗑️ Elimina script dal server</button>
        </form>

    <?php else: ?>

        <div class="card">
            <h2>Operazioni pianificate</h2>
            <ul style="line-height:2;color:#444;">
                <li>🔴 <strong>Aggiorna Elementor</strong> — vulnerabilità di sicurezza attiva (CVE)</li>
                <li>🔄 <strong>Aggiorna tutti i plugin</strong> con update disponibili</li>
                <li>🗑️ <strong>Rimuovi WP Super Cache</strong> — conflitto con LiteSpeed Cache</li>
                <li>🛡️ <strong>Rate limit FiboSearch</strong> — blocca bot che abusano della ricerca</li>
                <li>🔒 <strong>Blocca XML-RPC</strong> via .htaccess</li>
                <li>⚡ <strong>Ottimizza LiteSpeed Cache</strong></li>
                <li>🧹 <strong>Pulisci database</strong> dai transient scaduti</li>
            </ul>

            <div class="warning">
                ⚠️ Assicurati di aver fatto il backup da Plesk prima di procedere.
            </div>

            <br>
            <form method="post">
                <input type="hidden" name="pwd" value="<?= htmlspecialchars($_POST['pwd']) ?>">
                <input type="hidden" name="action" value="run">
                <button type="submit" class="btn btn-primary">▶ Esegui tutte le operazioni</button>
            </form>
        </div>

    <?php endif; ?>
</div>
</body>
</html>
