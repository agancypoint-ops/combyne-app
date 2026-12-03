<?php
// config.php - deployment settings for الأشيك (filled at deploy time)
define('DB_HOST', getenv('ALSHIK_DB_HOST') ?: 'localhost');
define('DB_NAME', getenv('ALSHIK_DB_NAME') ?: 'alshik');
define('DB_USER', getenv('ALSHIK_DB_USER') ?: 'alshik');
define('DB_PASS', getenv('ALSHIK_DB_PASS') ?: 'CHANGE_ME');
define('GEMINI_API_KEY', getenv('GEMINI_API_KEY') ?: '');
define('GEMINI_TEXT_MODEL', 'gemini-3.5-flash-lite');
define('GEMINI_IMAGE_MODEL', 'gemini-3.1-flash-image');
define('ADMIN_USERS', 'ahmedhamada');
