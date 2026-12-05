# blender-mcp

MCP-сервер Blender для DeepSeek Harness: аддон `MCP for Blender` ([mcp-for-blender](https://mcp-for-blender.com/)) +
stdio-сервер `blender-mcp.exe`, который говорит с Blender по сокету `127.0.0.1:9876`.

Репозиторий существует, потому что профиль DSH периодически чистится
(`check-profile.ps1`, обновления бандлов), и локальная папка
`D:\REPOS\GOS\.dsh-bundles\blender-mcp` однажды оказалась пустой. Здесь лежит
версионируемое определение сервера — его можно восстановить в любой момент.

## Что где лежит

| Файл | Назначение |
| --- | --- |
| `project/mcp.json` | Рабочее подключение: кладётся в `<проект>/.dsh/mcp.json` |
| `scripts/install-project.mjs` | Мержит запись `blender` в `.dsh/mcp.json` проекта |
| `cordis.patch.yml` | Тот же сервер как DSH-бандл (резервный путь установки) |
| `package.json` | Манифест бандла (`dsh.bundle.patch`) |

## Главное правило

Blender подключается **только в один проект** — через `.dsh/mcp.json` в его
корне. В профиль DSH (`~/.dsh/profiles/<name>/`) бандл не добавляется:
глобальный Blender раздувает контекст всех сессий и ломается при чистке профиля.

## Установка

### 1. Сервер (Python, один раз на машину)

```powershell
uvx mcp-for-blender --help          # проверка, что CLI доступен
uvx mcp-for-blender install-addon   # положить аддон в Blender
```

После установки аддона: Blender → Preferences → Add-ons → включить
`Interface: Blender MCP` (включён по умолчанию, версия 2.1). Сервер сокета
стартует автоматически при загрузке сцены; вручную — 3D Viewport → Sidebar
(`N`) → вкладка **MCP for Blender** → *Connect to MCP server*.

На этой машине сервер уже стоит:
`C:\Users\thedr\AppData\Local\Programs\Python\Python314\Scripts\blender-mcp.exe`.

### 2. Подключение к проекту

```powershell
cd D:\REPOS\GOS\alabuga-3d
node <путь к репо>\scripts\install-project.mjs --cwd .
```

или вручную — скопировать `project/mcp.json` в `<проект>/.dsh/mcp.json`
(если файл уже есть, добавить только блок `blender` в `mcpServers`).

Эквивалент через штатный хелпер DSH:

```powershell
node C:\Users\thedr\.dsh\bin\workspace-mcp.mjs add blender --cwd D:\REPOS\GOS\alabuga-3d
```

### 3. Перезапуск

Новый MCP подхватывается при создании сессии. Blender должен быть **открыт**:
без него сервер отвечает `Could not connect to Blender at 127.0.0.1:9876`.

## Проверка

1. Blender открыт, порт слушается:
   `Test-NetConnection 127.0.0.1 -Port 9876`
2. В сессии DSH есть инструменты `mcp__blender__*`.
3. `mcp__blender__get_addon_status` возвращает `blender_version` и
   `addon_version` (ожидается протокол 17, аддон 2.1).

## Диагностика

| Симптом | Причина |
| --- | --- |
| `Could not connect to Blender at 127.0.0.1:9876` | Blender закрыт или сокет-сервер аддона не запущен |
| Инструментов `mcp__blender__*` нет | В `.dsh/mcp.json` проекта нет записи `blender`; либо сессия создана до правки файла |
| Аддон пропал из Blender | `uvx mcp-for-blender install-addon`, затем включить в Preferences и перезапустить Blender |
| Порт слушается, но MCP молчит | Версия аддона не совпала: `get_addon_status` покажет `up_to_date: false` и команду обновления |

## Лицензия

Конфигурация и скрипты — MIT. Аддон `blender_mcp.py` — сторонний, GPL-3.0
(© Siddharth Ahuja), в репозиторий не копируется, ставится из `mcp-for-blender`.
