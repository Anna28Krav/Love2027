# Размещение с телефона без карты

Актуальный вариант проекта использует Cloudflare Workers Free + D1 и закрытый Supabase Storage Free. R2 не включай. Основные шаги создания проекта Supabase, закрытого bucket, D1 и четырёх секретов описаны в [DEPLOY_FREE_RU.md](DEPLOY_FREE_RU.md). Все команды `npx wrangler@4 ...`, проверки и сборка одинаковые; в телефонной рабочей среде отличается вход Cloudflare и подготовка файлов.

1. Создай приватный репозиторий `love-2027` на GitHub, включив README. На его странице открой **Code → Codespaces → Create codespace on main**. На телефоне удобнее режим браузера «Версия для ПК». Codespaces имеет квоту использования: не включай платные опции.
2. В Explorer среды Codespaces открой контекстное меню папки → **Upload...**, загрузи последний `love-2027.zip`. Дождись конца загрузки; при необходимости переименуй файл точно в `love-2027.zip`.
3. Открой **Terminal → New Terminal** в корне репозитория:

```sh
python3 -m zipfile -e love-2027.zip /tmp/love-2027-import
cp -a /tmp/love-2027-import/love-2027/. .
mv love-2027.zip /tmp/love-2027-upload.zip
node --version
```

Если Node младше 24 и доступен nvm:

```sh
nvm install 24
nvm use 24
```

4. Для входа Wrangler из Codespaces вместо перенаправления `localhost` подготовь токен своего Cloudflare. В Cloudflare **API Tokens → Create Token**, шаблон **Edit Cloudflare Workers**, только твой аккаунт; нужны права Workers Scripts Edit и D1 Edit с остальными правами шаблона. Права R2 в этом варианте не нужны.
5. В **GitHub Settings → Codespaces → Secrets** добавь `CLOUDFLARE_API_TOKEN` и `CLOUDFLARE_ACCOUNT_ID`, разреши их только этому репозиторию. Перезапусти Codespaces. Не пиши токен в файлы или чат.
6. Проверь `npx wrangler@4 whoami`. Дальше выполняй шаги 4–9 основной инструкции: Supabase Free, закрытый bucket, D1, конфиг, миграции, размещение и четыре секрета. `wrangler login` из инструкции Windows здесь уже не нужен, токен заменяет его.
7. Для копирования образца в Codespaces используй `cp wrangler.example.jsonc wrangler.jsonc`, а редактируй файл в Explorer. Блокнот и команду Windows `copy` здесь не используй.
8. После проверок сохрани проект:

```sh
git add .
git status --short
```

Проверь, что в списке нет ключей, `.env`, `.local`, личной памятки и ZIP. Затем:

```sh
git commit -m "Complete love-2027 without R2"
git push
```

При повторном импорте не перезаписывай свои изменения без отдельного коммита. После работы останови Codespaces на https://github.com/codespaces — размещённый Worker продолжит работать. Лимиты Supabase, возможная пауза и отсутствие автоматического переноса старых записей описаны в основной инструкции.
