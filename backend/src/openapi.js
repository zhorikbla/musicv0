const json = { 'application/json': { schema: { type: 'object' } } };
const ok = { description: 'Успешный ответ', content: json };
const secured = [{ bearerAuth: [] }];

function operation(summary, method, secure = false) {
  return { summary, ...(secure ? { security: secured } : {}), responses: method === 'delete' ? { 204: { description: 'Удалено' }, 401: { $ref: '#/components/responses/Error' } } : { 200: ok, 201: ok, 400: { $ref: '#/components/responses/Error' }, 401: { $ref: '#/components/responses/Error' }, 403: { $ref: '#/components/responses/Error' }, 404: { $ref: '#/components/responses/Error' } } };
}

const route = (path, method, summary, secure = false) => [path, { [method]: operation(summary, method, secure) }];

export const openapi = {
  openapi: '3.1.0',
  info: { title: 'MusNews REST API', version: '0.2.0', description: 'Фактические маршруты MVP MusNews. Все изменяющие запросы принимают JSON.' },
  servers: [{ url: '/api/v1' }],
  tags: [{ name: 'Auth' }, { name: 'Content' }, { name: 'Events' }, { name: 'Account' }, { name: 'Admin' }],
  paths: [
    route('/health', 'get', 'Проверка API'), route('/ready', 'get', 'Проверка доступности БД'), route('/admin/rss/sources/{id}/import', 'post', 'Импорт разрешённого RSS', true), route('/home', 'get', 'Данные главной'),
    route('/auth/register', 'post', 'Регистрация'), route('/auth/login', 'post', 'Вход'), route('/auth/me', 'get', 'Текущий пользователь', true),
    route('/profile', 'get', 'Профиль', true), route('/profile', 'patch', 'Изменить профиль', true), route('/profile/theme', 'patch', 'Изменить тему', true), route('/profile/password', 'patch', 'Изменить пароль', true),
    route('/artists', 'get', 'Список артистов'), route('/artists/{slug}', 'get', 'Карточка артиста'), route('/artists/{id}/subscribe', 'post', 'Подписаться на артиста', true), route('/artists/{id}/subscribe', 'delete', 'Отписаться от артиста', true), route('/artist-verifications', 'post', 'Заявка артиста', true), route('/artist-verifications/me', 'get', 'Мои заявки артиста', true),
    route('/communities', 'get', 'Список сообществ'), route('/communities/{slug}', 'get', 'Карточка сообщества'), route('/communities/{id}/subscribe', 'post', 'Подписаться на сообщество', true), route('/communities/{id}/subscribe', 'delete', 'Отписаться от сообщества', true), route('/community-requests', 'post', 'Заявка сообщества', true), route('/community-requests/me', 'get', 'Мои заявки сообщества', true), route('/communities/me', 'patch', 'Изменить своё сообщество', true),
    route('/posts', 'get', 'Лента и FAN MODE'), route('/posts', 'post', 'Создать публикацию', true), route('/posts/{id}', 'get', 'Публикация'), route('/posts/{id}', 'patch', 'Изменить публикацию', true), route('/posts/{id}', 'delete', 'Удалить публикацию', true),
    route('/posts/authors', 'get', 'Доступные авторы', true), route('/posts/{id}/reaction', 'put', 'Поставить реакцию', true), route('/posts/{id}/reaction', 'delete', 'Удалить реакцию', true), route('/posts/{id}/bookmark', 'post', 'Добавить закладку', true), route('/posts/{id}/bookmark', 'delete', 'Удалить закладку', true), route('/bookmarks', 'get', 'Закладки', true),
    route('/events', 'get', 'Список мероприятий'), route('/events', 'post', 'Создать мероприятие', true), route('/events/options', 'get', 'Опции редактора мероприятия', true), route('/events/{slug}', 'get', 'Мероприятие'), route('/events/{id}', 'patch', 'Изменить мероприятие', true), route('/events/{id}/attendance', 'put', 'Статус посещения', true), route('/events/{id}/attendance', 'delete', 'Удалить статус посещения', true), route('/events/{id}/subscribe', 'post', 'Подписка на изменения', true), route('/events/{id}/subscribe', 'delete', 'Отписка от изменений', true),
    route('/search', 'get', 'Поиск'), route('/charts', 'get', 'Текущие чарты'), route('/charts/{type}', 'get', 'Чарт по типу'), route('/notifications', 'get', 'Уведомления', true), route('/notifications/read-all', 'patch', 'Прочитать все уведомления', true), route('/notifications/{id}/read', 'patch', 'Прочитать уведомление', true),
    route('/admin/overview', 'get', 'Данные админ-панели', true), route('/admin/users/{id}', 'patch', 'Блокировка пользователя', true), route('/admin/artists', 'post', 'Создать артиста', true), route('/admin/artists/{id}', 'patch', 'Изменить артиста', true), route('/admin/artist-verifications/{id}', 'patch', 'Решение по заявке артиста', true), route('/admin/communities', 'post', 'Создать сообщество', true), route('/admin/communities/{id}', 'patch', 'Изменить сообщество', true), route('/admin/community-requests/{id}', 'patch', 'Решение по заявке сообщества', true), route('/admin/posts/{id}/moderation', 'patch', 'Модерация поста', true), route('/admin/reaction-options/{id}', 'delete', 'Удалить вариант реакции', true), route('/admin/events/{id}/moderation', 'patch', 'Модерация мероприятия', true), route('/admin/events/{id}/status', 'patch', 'Статус мероприятия', true), route('/admin/venues', 'post', 'Создать площадку', true), route('/admin/venues/{id}', 'patch', 'Изменить площадку', true), route('/admin/cities', 'post', 'Создать город', true), route('/admin/cities/{id}', 'patch', 'Изменить город', true), route('/admin/charts/{id}', 'put', 'Обновить чарт', true), route('/admin/featured-blocks/{type}', 'put', 'Обновить блок 90', true), route('/admin/actions', 'get', 'Журнал действий', true),
  ].reduce((paths, [path, methods]) => ({ ...paths, [path]: { ...paths[path], ...methods } }), {}),
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    responses: { Error: { description: 'Ошибка', content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} } } } } } } } },
  },
};


// Feed and private bookmarks share the same opaque cursor pagination.
const pagingParameters = (defaultLimit) => [
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: defaultLimit } },
  { name: 'cursor', in: 'query', description: 'Непрозрачный nextCursor предыдущей страницы', schema: { type: 'string' } },
];
openapi.paths['/posts'].get.parameters = [
  ...pagingParameters(15),
  { name: 'mode', in: 'query', schema: { type: 'string', enum: ['all', 'fan'], default: 'all' } },
  { name: 'category', in: 'query', schema: { type: 'string', enum: ['NEWS', 'RELEASE', 'ANNOUNCEMENT'] } },
];
openapi.paths['/bookmarks'].get.parameters = pagingParameters(20);


// Week 3: event IDs make retries idempotent; only aggregate analytics are exposed.
openapi.paths['/posts/{id}/read'] = { post: {
  ...operation('Зафиксировать открытие опубликованной новости', 'post'),
  parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
  requestBody: { required: true, content: { 'application/json': { schema: {
    type: 'object', required: ['eventId'], properties: { eventId: { type: 'string', format: 'uuid' } },
  } } } },
} };
openapi.paths['/admin/analytics'] = { get: {
  ...operation('Сводка открытий по публикациям (только администратор)', 'get', true),
  parameters: [{ name: 'days', in: 'query', schema: { type: 'string', enum: ['7', '30'], default: '7' } }],
} };
