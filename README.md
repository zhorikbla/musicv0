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
