# OpenCode Shared Kit

Очищенная библиотека для OpenCode: скиллы, шаблон конфига MCP и правила работы.
Собрано под сценарии: **Cloudflare (Workers/Pages/D1/KV/R2)**, **Telegram-боты**, **Obsidian**, разработка, ревью, деплой и исследование.

В репо **нет токенов, ключей, почт, телефонов и путей к личным хранилищам** — всё персональное вырезано при сборке.

## Состав
- `skills/` — 150 скиллов в формате Agent Skills (`<категория>/<id>/SKILL.md`). OpenCode находит их по `SKILL.md` внутри подпапок.
  - `process/obsidian-vault-locate` — автообнаружение хранилища Obsidian через `obsidian.json` / маркер `.obsidian` и вечное закрепление пути в `~/.config/opencode/obsidian-vault.path` + `AGENTS.md`.
  - `process/session-close-ritual` — «закрой сессию»: итог в заметку Obsidian + ретроспектива граблей, без внешних задачников.
- `opencode.jsonc.example` — шаблон глобального конфига с MCP-серверами (Cloudflare Code Mode, Context7, Obsidian Local REST API, опционально sequential-thinking / GitHub).
- `AGENTS.md.example` — базовые правила для `~/.config/opencode/AGENTS.md`.
- `plugins/rtk.ts` — опциональный локальный плагин (переписывание команд через `rtk`, нужен установленный `rtk` в PATH).

## Установка (одна команда)
```bash
npx -y skills add <OWNER>/<REPO> --skill '*' --yes --global -a opencode
```
Скиллы встанут в `~/.agents/skills/` и подхватятся OpenCode автоматически. Альтернатива — прописать в `~/.config/opencode/opencode.jsonc`:
```jsonc
{
  "skills": ["https://raw.githubusercontent.com/<OWNER>/<REPO>/main/"]
}
```
(для HTTP-каталога нужен `index.json`; проще использовать `npx skills add`).

## Секреты
Никогда не храните токены в конфиге и в git. Используйте переменные окружения (`{env:CLOUDFLARE_API_TOKEN}`, `{env:OBSIDIAN_API_KEY}`, `{env:TELEGRAM_BOT_TOKEN}`) либо отдельную папку вне репозитория со ссылками `{file:<путь>/<файл>}` (если ваша версия OpenCode поддерживает `{file:...}`).

## Обновление
```bash
npx -y skills add <OWNER>/<REPO> --skill '*' --yes --global -a opencode
```
