# MusNews

MusNews — русскоязычная музыкальная новостная платформа. В репозитории настроены React/Vite, Express, PostgreSQL, Prisma, первая миграция и демонстрационный seed, а также реализован интерактивный адаптивный макет главной страницы.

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
- PostgreSQL: `localhost:5432`.

Главная страница включает ленту с фильтрами, FAN MODE, реакции и закладки, поиск, карточки артистов и сообществ, афиши, карту, недельные чарты, профиль, светлую/тёмную темы и адаптивную мобильную навигацию. Контент загружается через встроенный `fetch()` из PostgreSQL-маршрута `/api/v1/home`. Если backend выключен, фронтенд использует контролируемый fallback из `frontend/src/data/homeData.js`.

Публичные карточки открываются отдельными маршрутами `/artists/:slug` и `/communities/:slug`. Регистрация и вход работают через JWT, пароли хешируются bcrypt. Подписки авторизованного пользователя сохраняются в PostgreSQL.

Для интерактивной карты укажите ключ Yandex Maps JavaScript API 3.0 в `VITE_YANDEX_MAPS_API_KEY`. В поле «Ограничение по HTTP Referer» в кабинете Яндекса добавьте `localhost` без протокола и порта. Изменения применяются до 15 минут. Без ключа или при ошибке API интерфейс показывает локальную схему с теми же площадками и маркерами.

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

Все рейтинги, события, ссылки и блоки `90` являются демонстрационными. Блоки `90` пока хранятся в `frontend/src/data/featured90.js`, как разрешено спецификацией, и не представлены отдельной таблицей БД.

## Структура

```text
frontend/                 React + Vite, JSX и обычный CSS
  public/media/           статические демонстрационные медиа
  src/                    будущие UI-модули по слоям
backend/                  Node.js + Express
  prisma/schema.prisma    целевая модель данных
  prisma/migrations/      первая SQL-миграция с CHECK-ограничениями
  prisma/seed.js          идемпотентные демонстрационные данные
  src/                    каркас модульного монолита
docs/SPEC.md              источник истины по продукту
docker-compose.yml        локальный PostgreSQL
```

## Текущее API

```http
GET /api/v1/health
GET /api/v1/home
POST /api/v1/auth/register
POST /api/v1/auth/login
GET /api/v1/auth/me
POST /api/v1/artists/:id/subscribe
DELETE /api/v1/artists/:id/subscribe
POST /api/v1/communities/:id/subscribe
DELETE /api/v1/communities/:id/subscribe
```

`/health` возвращает:

```json
{
  "data": {
    "status": "ok",
    "service": "musnews-api"
  }
}
```

`/home` агрегирует из Prisma ограниченный набор данных главной страницы: публикации, артистов, сообщества, афиши и два недельных чарта. Авторизация и подписки реализованы серверными маршрутами; остальные бизнес-маршруты добавляются по порядку из `docs/SPEC.md`.
