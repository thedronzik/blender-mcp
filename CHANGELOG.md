# Changelog

Все заметные изменения blender-mcp. Формат: `## <версия> — <дата>` и список пунктов.
Несовместимые изменения помечаются `BREAKING:`.

## 1.0.0 — 2026-12-06

- Репозиторий создан как durable-копия подключения Blender MCP после того, как
  чистка профиля DSH удалила локальный бандл `D:\REPOS\GOS\.dsh-bundles\blender-mcp`.
- Подключение остаётся проектным: `<проект>/.dsh/mcp.json`, в профиль не ставится.
- `scripts/background-blender.py` — сервер MCP в `blender -b` с ручной прокачкой
  очереди команд: работает без окна и без записи в панели задач.
- `scripts/with-blender.mjs` — точка входа stdio: переиспользует живой Blender или
  поднимает фоновый и оставляет его для следующих сессий.
- `scripts/install-project.mjs` — режимы `background` (по умолчанию) и `gui`.
- `scripts/stop-background.ps1` — остановка фонового Blender, не трогает GUI.
- `cordis.patch.yml` — тот же сервер как DSH-бандл (резервный путь).
- Оформление: баннер, значки, `LICENSE`, `CHANGELOG`.
