# Бэкенд ленты MusNews

## Схема БД

Четыре таблицы для импорта новостей и избранного. Пользователь и внешний источник связаны с опубликованными новостями через существующую модель постов MusNews.

```mermaid
erDiagram
    users ||--o{ bookmarks : saves
    posts ||--o{ bookmarks : saved_as
    users o|--o{ posts : publishes_as_admin
    rss_sources o|--o{ posts : provides

    users {
        uuid id PK
        text username UK
        text role
    }
    rss_sources {
        uuid id PK
        varchar name
        varchar url UK
    }
    posts {
        uuid id PK
        uuid adminAuthorId FK
        uuid rssSourceId FK
        char rssItemKey
        text title
        text body
        text sourceUrl
        timestamp publishedAt
        text moderationState
    }
    bookmarks {
        uuid userId PK, FK
        uuid postId PK, FK
        timestamp createdAt
    }
```

Пара `(rssSourceId, rssItemKey)` уникальна. Импорт использует GUID или Atom ID, а при их отсутствии — ссылку. Первичный ключ `(userId, postId)` обеспечивает одну закладку на пользователя и пост. Скрытые и будущие публикации недоступны в ленте и избранном. SQL находится в [миграции Prisma](prisma/migrations/20261211000000_rss_and_bookmarks/migration.sql).

## Запуск импорта

Подготовьте локальную тестовую БД из корня проекта. Команды ниже рассчитаны на PowerShell.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --wait postgres
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
```

### Воспроизводимая проверка на трёх новостях

1. В первом терминале запустите [тестовую RSS-ленту](test/fixtures/musnews.xml) по адресу `http://127.0.0.1:8787/musnews.xml`.

   ```powershell
   node backend/scripts/serve-rss-fixture.js
   ```

2. Во втором терминале запустите API. Режим `test` разрешает импорт по HTTP с адреса `127.0.0.1`.

   ```powershell
   $env:NODE_ENV = 'test'
   npm run start
   ```

3. В третьем терминале зарегистрируйте источник, войдите под демо-администратором и дважды вызовите импорт.

   ```powershell
   $env:NODE_ENV = 'test'
   $api = 'http://localhost:3000/api/v1'
   $source = npm --workspace backend run --silent rss:source -- 'MusNews Test' 'http://127.0.0.1:8787/musnews.xml' | ConvertFrom-Json
   $credentials = @{ email = 'admin@musnews.local'; password = 'MusNewsDemo2026!' } | ConvertTo-Json
   $session = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType 'application/json' -Body $credentials
   $headers = @{ Authorization = "Bearer $($session.data.token)" }
   $import = "$api/admin/rss/sources/$($source.id)/import"
   (Invoke-RestMethod $import -Method Post -Headers $headers).data
   (Invoke-RestMethod $import -Method Post -Headers $headers).data
   (Invoke-RestMethod "$api/posts?category=NEWS&limit=50").data |
     Where-Object { $_.rssSource.id -eq $source.id } | Select-Object title, sourceUrl
   ```

   Результат первого импорта на свежей базе — `imported=3`, `duplicates=0`, `skipped=0`. Повторный запрос возвращает `imported=0`, `duplicates=3`, `skipped=0`. В ленте появятся «Тест: вышел альбом „Север“», «Тест: концерт в Москве» и «Тест: премьера клипа».

Для проверки с внешним источником зарегистрируйте прямой HTTPS-адрес RSS или Atom и подставьте выданный UUID в тот же запрос. Импорт также проверен на [The Guardian Music](https://www.theguardian.com/music/rss).

Избранное доступно через `GET /bookmarks`, `POST /posts/{id}/bookmark` и `DELETE /posts/{id}/bookmark`. Используйте JWT зарегистрированного пользователя. Контракт маршрутов описан в [OpenAPI](openapi.yaml).

Импорт сохраняет заголовок, до 500 символов описания, дату и ссылку на публикацию. Публикации из RSS попадают в общую ленту в категорию `NEWS` и доступны через `/posts` и `/home`. FAN MODE формируется из подписок на артистов и сообщества.

## Тесты и логи

`npm test` запускает модульные тесты. Чтобы также проверить HTTP API, задайте `TEST_DATABASE_URL` для отдельной базы с применёнными миграциями. Интеграционный тест загружает этот же RSS-файл по HTTP и сохраняет новости в PostgreSQL.

GitHub Actions поднимает PostgreSQL 17, применяет миграции, дважды загружает демонстрационные данные, запускает тесты и публикует `backend-ci-log`. Сервер выводит структурированные JSON-записи в stdout и stderr. Заголовок `X-Request-Id` связывает запрос с логами. Импорт также записывается в `admin_actions`.
