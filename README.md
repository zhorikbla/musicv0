# MusNews

MusNews — русскоязычная музыкальная новостная платформа. Это монорепозиторий React/Vite + Express/Prisma/PostgreSQL с рабочей лентой, FAN MODE, артистами, сообществами, мероприятиями, личным кабинетом и административной панелью.

## Требования

- Node.js 22 или новее;
- npm 10 или новее;
- Docker с Docker Compose.

## Быстрый запуск

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

После запуска доступны:

- фронтенд: <http://localhost:5173>;
- проверка API: <http://localhost:3000/api/v1/health>;
- данные главной: <http://localhost:3000/api/v1/home>;
- документация API: <http://localhost:3000/api/docs>;
- OpenAPI JSON: <http://localhost:3000/api/v1/openapi.json>;
- PostgreSQL: `localhost:5432`.

Главная страница включает ленту с серверными фильтрами и пагинацией, FAN MODE, реакции и закладки, поиск, афишу, карту, текущие чарты, блоки `90`, светлую/тёмную темы и мобильную навигацию. У артистов есть вкладки публикаций, упоминаний и концертов; у сообществ — публикации и мероприятия. Отдельно работают страницы публикации и мероприятия, редакторы, профиль с подписками/закладками/историей и заявки на артиста или сообщество.

Регистрация и вход работают через JWT, пароли хешируются bcrypt. Все подписки, реакции, закладки и статусы посещения сохраняются в PostgreSQL. Административная панель доступна по `/admin` только пользователю с ролью `ADMIN`.

Для интерактивной карты укажите ключ **JavaScript API и HTTP Геокодер** (используется только JavaScript API 3.0) в `VITE_YANDEX_MAPS_API_KEY`. В кабинете разработчика Яндекса откройте ключ → «Ограничения» → «Ограничение по HTTP Referer» и добавьте `localhost` и `127.0.0.1` без протокола, пути и порта. Сохраните изменения и подождите до 15 минут. Перезапустите Vite после изменения `.env`. Без ключа или при ошибке SDK интерфейс показывает локальную схему с координатами тех же площадок.

Если порт `5432` занят, измените одновременно `POSTGRES_PORT` и порт в `DATABASE_URL` внутри `.env`, например на `55439`.

## Команды

```bash
npm run dev             # frontend и backend одновременно
npm run dev:frontend    # только Vite
npm run dev:backend     # только Express в watch-режиме
npm run build           # production-сборка frontend
npm run db:validate     # проверка Prisma schema
npm run db:generate     # генерация Prisma Client
npm run db:migrate      # применение подготовленных миграций
npm run db:migrate:dev  # создание миграции при разработке модели
npm run db:seed         # повторяемое демо-наполнение
npm run check           # Prisma validate и сборка frontend
npm run test:smoke      # сквозная проверка API на запущенном backend
npm run test:clean-db   # миграции + двойной seed во временной схеме
```

Остановить инфраструктуру:

```bash
docker compose down
```

Команда сохраняет данные в Docker volume `musicv0_postgres_data_v2`. Удаление volume намеренно не входит в обычный сценарий.

## Демонстрационные аккаунты

Для всех аккаунтов пароль: `MusNewsDemo2026!`.

| Сценарий | Email | Username |
|---|---|---|
| Администратор | `admin@musnews.local` | `admin` |
| Обычный пользователь | `listener@musnews.local` | `listener` |
| Верифицированный артист | `artist@musnews.local` | `sever` |

Также seed создаёт владельцев сообществ, непривязанного артиста, подписки для проверки дедупликации FAN MODE, публикации трёх категорий, скрытый пост, мероприятия четырёх состояний, города и площадки Москвы и Санкт-Петербурга, текущие чарты и системные данные.

Все рейтинги, события, ссылки и блоки `90` являются демонстрационными. Текущие чарты и четыре блока `90` хранятся в PostgreSQL и вручную управляются через админ-панель.

## Структура

```text
frontend/                 React + Vite, JSX и обычный CSS
  public/media/           статические демонстрационные медиа
  src/                    будущие UI-модули по слоям
backend/                  Node.js + Express
  prisma/schema.prisma    целевая модель данных
  prisma/migrations/      версионированные SQL-миграции с CHECK-ограничениями
  prisma/seed.js          идемпотентные демонстрационные данные
  src/                    каркас модульного монолита
docs/SPEC.md              источник истины по продукту
docker-compose.yml        локальный PostgreSQL
```

## Текущее API

Фактические публичные, пользовательские и административные маршруты перечислены в OpenAPI: `GET /api/v1/openapi.json`. Все приватные маршруты принимают `Authorization: Bearer <JWT>`, а ошибки имеют единый формат `{ "error": { "code", "message", "details" } }`.

`/health` возвращает:

```json
{
  "data": {
    "status": "ok",
    "service": "musnews-api"
  }
}
```

`/home` агрегирует из Prisma ограниченный набор публичных данных главной страницы. Основная лента загружается через `/posts` и поддерживает `mode`, `category`, `cursor` и `limit`; серверный FAN MODE требует авторизацию.

## CI/CD, RSS, мониторинг (этап релиза)

- `.github/workflows/ci.yml`: PostgreSQL 17, установка по lockfile, миграции, повторный seed, изолированная проверка чистой БД, RSS/unit, HTTP API, сборка, smoke, Playwright. Логи и отчёт публикуются артефактом.
- `.github/workflows/deploy.yml`: вызывается из CI только после успешных тестов и push в `main`. Сначала на временном GitHub runner разворачивает тот же SHA через Docker Compose, проверяет приложение, БД, Prometheus, Grafana и правила оповещений, сохраняет `musnews-deploy-evidence`, удаляет тестовые контейнеры и тома. Затем тот же SHA разворачивается на зарегистрированном Ubuntu ARM64 runner. Постоянный деплой включается переменной репозитория `MUSNEWS_REMOTE_DEPLOY_ENABLED=true`; публичный адрес задаётся переменной `PUBLIC_URL`.
- `compose.prod.yml`: production-сборка React + Express, PostgreSQL, Prometheus, Node Exporter, Grafana. Все опубликованные порты контейнеров привязаны к 127.0.0.1; внешний HTTPS — host Nginx. Настройки и секреты вне репозитория в `/opt/musnews/shared/.env`; пример — `deploy/production.env.example`. Пароли БД — случайный hex без спецсимволов, чтобы DATABASE_URL был корректным.
- `GET /api/v1/ready` проверяет БД, `GET /api/v1/health` — живость API. `/metrics` доступен внутри сети Compose, Nginx не проксирует его наружу.
- Логи JSON: `journalctl CONTAINER_TAG=musnews/musnews-backend-1 --since today`; либо `docker compose ... logs backend`. Настройка хранения — `deploy/journald-musnews.conf`. Dashboard: SSH tunnel `ssh -L 3001:127.0.0.1:3001 -L 9090:127.0.0.1:9090 deploy@SERVER`.

Локальные проверки с тестовой БД (не production):

```bash
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run test:unit
# Linux/macOS shell. TEST_DATABASE_URL должен указывать на отдельную
# мигрированную БД с демонстрационными аккаунтами:
TEST_DATABASE_URL='postgresql://musnews:...@127.0.0.1:5432/musnews_test?schema=public' npm run test:api
VITE_API_URL=http://127.0.0.1:3000/api/v1 npm run build
npx playwright install chromium
# API запущен с FRONTEND_ORIGIN=http://127.0.0.1:4173:
npm run test:frontend
```

RSS: импорт из ветки `backend/rss-news-bookmarks` адаптирован к основному API. Оператор задаёт доверенные HTTPS-домены через `RSS_ALLOWED_HOSTS` (только авторизованные источники без приватных адресов). В тестах разрешён локальный fixture. Регистрация источника: `npm --workspace backend run rss:source -- "Имя" "https://ДОВЕРЕННЫЙ-ДОМЕН/feed.xml"`. Импорт: `POST /api/v1/admin/rss/sources/{id}/import` с JWT администратора. Дедупликация по источнику и хешу ID. Внешние источники не настроены по умолчанию; публичный парсер не включает автоматический сбор RSS.

В production seed никогда не запускается автоматически. Для закрытого учебного стенда допускается однократное заполнение пустой БД с разными сильными 20+ символьными `DEMO_SEED_PASSWORD` и `DEMO_ADMIN_PASSWORD` (не более 72 байт), не публикуйте их. Это демо-данные. Для настоящего сервиса необходима отдельная процедура первичного администратора и редакционного наполнения.

### Постоянный Ubuntu runner

Runner устанавливается отдельным системным сервисом под непривилегированным пользователем из группы Docker. Его рабочие файлы не являются live-релизом: проверенный commit распаковывается в `/opt/musnews/releases/<SHA>`, а секреты хранятся только в `/opt/musnews/shared/.env` с правами `600`. Каталог `/opt/musnews/current` указывает на последний успешно проверенный релиз. Для локальной VirtualBox VM допустим `PUBLIC_URL` с `http://`; для публичного сервера используйте HTTPS.

Для локальной VM пример host Nginx находится в `deploy/nginx-local-vm.conf.example`. Он публикует приложение на порту `80`, но не открывает Grafana, Prometheus, PostgreSQL или backend напрямую. Для настоящего домена используйте `deploy/nginx-host.conf.example` и выпустите TLS-сертификат.

### Нагрузка (неделя 2)

После миграций/seed запустите backend на локальном тестовом стенде и выполните `npm run test:load`.
Сценарий ограничен loopback, выполняет три раунда по 120 измеряемых GET /api/v1/home (6 клиентов, 6 прогревочных запросов на раунд), проверяет HTTP 200 и JSON, выводит p50/p95, максимум, RPS и ошибки. Любая ошибка завершает команду ненулевым кодом. В CI сценарий работает против Express и PostgreSQL и журнал сохраняется в артефакте `musnews-test-evidence` как `load-ci.log`. Результат изолированного прогона тестировщика с Prisma-фикстурой нельзя считать измерением production.

## Неделя 3: аналитика и улучшения

Работа ведется в отдельной ветке `week3-analytics` на основе проверенной `week2-ci-cd`. CI выполняет миграции, тесты API и Playwright; постоянный сервер не требуется. Автоматический учебный CD недели 2 не запускается из новой ветки.

- При успешной загрузке страницы публикации UI отправляет `POST /api/v1/posts/:id/read` с случайным UUID `eventId`. Повторная доставка того же ID не увеличивает число просмотров. Простое чтение API, лента, скрытые и будущие посты не считаются. Это открытия страниц, не уникальные пользователи и не прочтения до конца. Удаление поста каскадно удаляет его события.
- События в PostgreSQL: ID события, ID поста, время UTC, признак авторизации. В структурированном логе `analytics.post_read` только ID поста и признак авторизации. Не сохраняются ID аккаунта, IP, cookie, токен или устройство. Отчет `GET /api/v1/admin/analytics?days=7|30` доступен только администратору. Верхние 10 публикаций, общий счетчик, гости/авторизованные. Окно отчета не является сроком хранения: для длительной эксплуатации нужна политика очистки.
- В интерфейсе детали показываются просмотры; в админ-панели появился раздел «Аналитика», период 7/30 дней, обновление, пустое/ошибочное состояние. Недоступность аналитики не мешает чтению.
- Публичный `GET /api/v1/home` кэшируется в памяти на 10 секунд, параллельные запросы объединяются. Заголовок X-MusNews-Cache: MISS/HIT/COALESCED; успешные мутации API (кроме событий просмотров) сбрасывают кэш, ошибки не кэшируются. Персональные ленты не кэшируются. В ленте, деталях и закладках Prisma загружает реакции/закладки только текущего читателя, оставляя общие счетчики реакций. Индексы по времени и публикации добавлены миграцией.
- CI: `npm run test:unit`, `npm run test:api`, `npm run test:frontend`. В api-ci.log строки WEEK3_CACHE (фактические SQL-запросы MISS/HIT) и WEEK3_READS (контрольный сценарий). Тестовые открытия не являются статистикой реальной аудитории.

## Week 4 — educational release

Use the separate `week4-release` branch. CI runs all regression suites, non-destructive security probes against its own PostgreSQL, and a production-format single-origin bundle (Express serves React assets and history routes, API stays JSON). Local CI is not evidence that a public deployment is online.

`render.yaml` describes a free web service and a private-access-only free PostgreSQL database for a temporary demonstration (database expires after 30 days; site may sleep). Create a New Blueprint in Render, select this repository and branch, verify both plans are Free ($0) before applying. Render generates three separate secrets for JWT and demo accounts; never publish them. Initial startup migrates and seeds only an empty user table. The service URL assigned by Render is the site URL; add `/api/docs` for API documentation or `/api/v1/ready` for database readiness.

After deployment use `npx playwright install chromium` and `npm run test:deployed -- https://YOUR-APP.onrender.com`. It tests public API groups and real browser routes, including mobile size, plus optional authenticated flows when the test passwords are privately assigned to `DEPLOYED_USER_PASSWORD` and `DEPLOYED_ADMIN_PASSWORD` in the local environment. Save `frontend/test-results/deployed` screenshots and terminal log. No public admin credentials are committed. The Yandex Maps API key remains optional: without a valid referrer-restricted key, the app renders its fallback schematic rather than a live map.
