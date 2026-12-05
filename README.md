<p align="center">
  <img src="assets/banner.svg" alt="blender-mcp — Blender MCP для DeepSeek Harness" width="100%">
</p>

<p align="center">
  <a href="https://github.com/thedronzik/blender-mcp/releases"><img alt="version" src="https://img.shields.io/badge/version-1.0.0-4d6bfe?style=flat-square"></a>
  <a href="./LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-39d3c3?style=flat-square"></a>
  <img alt="Blender" src="https://img.shields.io/badge/Blender-5.3-f2682a?style=flat-square">
  <img alt="transport" src="https://img.shields.io/badge/MCP-stdio-6b7fa8?style=flat-square">
  <a href="CHANGELOG.md"><img alt="changelog" src="https://img.shields.io/badge/changelog-1.0.0-6b7fa8?style=flat-square"></a>
</p>

<p align="center">
  <b>Blender в DeepSeek Harness: сцена, bpy-код, ассеты и рендеры через один MCP-сервер —
  причём Blender может быть закрыт, окно поднимается в фоне и в панели задач не висит.</b>
</p>

---

## Что это

MCP-сервер [`mcp-for-blender`](https://mcp-for-blender.com/) (бывший `blender-mcp`) плюс
тонкий слой, который делает его пригодным для работы без открытого Blender.

| Часть | Где живёт | Роль |
| --- | --- | --- |
| `blender-mcp.exe` | Python 3.14, `…\Scripts\` | stdio-сервер: инструменты `mcp__blender__*` |
| `blender_mcp.py` | аддон Blender (`…\5.3\scripts\addons\`) | сокет `127.0.0.1:9876` внутри Blender, протокол 17 |
| `scripts/background-blender.py` | этот репозиторий | поднимает тот же сокет в `blender -b` — без окна |
| `scripts/with-blender.mjs` | этот репозиторий | точка входа MCP: переиспользует живой Blender или поднимает фоновый |

Репозиторий появился после того, как чистка профиля DSH удалила локальный бандл
`D:\REPOS\GOS\.dsh-bundles\blender-mcp`. Определение сервера теперь лежит здесь и
восстанавливается одной командой.

## Установка

### 1. Сервер и аддон (один раз на машину)

```powershell
uvx mcp-for-blender --help          # CLI на месте
uvx mcp-for-blender install-addon   # положить аддон в Blender
```

После установки: Blender → Preferences → Add-ons → включить `Interface: Blender MCP`
(версия 2.1). Аддон сам поднимает сервер при загрузке сцены; вручную —
3D Viewport → `N` → вкладка **MCP for Blender** → *Connect to MCP server*.

### 2. Подключение только к проекту

```powershell
cd D:\REPOS\GOS\alabuga-3d
node D:\REPOS\GOS\blender-mcp\scripts\install-project.mjs --cwd .
```

Пишет `<проект>/.dsh/mcp.json`, остальные серверы не трогает. В профиль DSH не
ставится: глобальный Blender раздувает контекст каждой сессии.

## Два режима

| Режим | Что происходит | Команда |
| --- | --- | --- |
| **background** (по умолчанию) | если порт `9876` свободен — поднимается `blender -b` без окна и живёт между сессиями; если открыт GUI Blender — просто подключается к нему | `install-project.mjs` |
| **gui** | сервер сразу говорит с уже открытым Blender, ничего не запускает | `install-project.mjs --mode gui` |

Фоновый Blender не виден в панели задач и не перезапускается на каждый промт:
первый ход поднимает его, следующие — переиспользуют тот же процесс (порт занят →
новый не нужен). Остановить:

```powershell
pwsh -File D:\REPOS\GOS\blender-mcp\scripts\stop-background.ps1
```

Фоновый процесс завершается сам, если Blender упал, — тогда следующий ход поднимет
новый.

## Почему аддон не умеет `-b` сам

Аддон выполняет команды на главном потоке Blender через `bpy.app.timers`
(потоки bpy трогать нельзя). В `blender -b` цикла таймеров нет, поэтому `start()`
отказывается:

```text
BlenderMCP: cannot start server in background mode (blender -b) - commands would never execute
```

`background-blender.py` не патчит аддон: он создаёт сервер сам и **сам крутит
очередь команд** в цикле скрипта — этот цикл и есть главный поток. Отсюда рабочая
схема «Blender закрыт, окно нигде не висит, MCP отвечает».

Проверено на Blender 5.3.0 / аддон 2.1 / протокол 17: `initialize` и
`tools/call get_addon_status` отвечают из `-b`-процесса.

## Инструменты

`mcp__blender__*` — чтение сцены, выполнение bpy-кода, работа с материалами,
импорт/экспорт, скриншот вьюпорта, поиск ассетов и генераторы (если подключены).
Полный список отдаёт сам сервер; в проекте «Алабуга 3D» обычно нужны
`get_scene_info`, `execute_blender_code`, `get_viewport_screenshot`, `import_asset`.

## Диагностика

| Симптом | Причина и что делать |
| --- | --- |
| `Could not connect to Blender at 127.0.0.1:9876` | порт свободен и фоновый Blender не поднялся: `BLENDER_EXE`? запусти `with-blender.mjs` вручную и смотри stderr |
| Инструментов `mcp__blender__*` нет | в `.dsh/mcp.json` проекта нет записи `blender`, либо сессия создана до правки файла |
| `up_to_date: false` в `get_addon_status` | аддон старее сервера: `uvx mcp-for-blender install-addon`, затем перезапустить Blender |
| Фоновый Blender ест память | `stop-background.ps1` |
| Нужен GUI для скриншотов и рендера | `install-project.mjs --mode gui` и открытый Blender |

## Ссылки

- `mcp-for-blender`: <https://mcp-for-blender.com/> (сервер и аддон, сторонний код)
- DeepSeek Harness: профили, бандлы, `cordis.patch.yml` — см. документацию DSH

## Лицензия

MIT © 2026 thedronzik. Аддон `blender_mcp.py` — сторонний, GPL-3.0 © Siddharth Ahuja,
в репозиторий не копируется.
