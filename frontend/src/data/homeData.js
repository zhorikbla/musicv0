export const posts = [
  {
    id: 'release-emotions', category: 'RELEASE', author: 'MUSNEWS', verified: true,
    time: 'В пятницу · Релизы', title: 'Scally Milano выпустил альбом «Эмоции»',
    body: 'Новый альбом российского рэпера: личные истории, мрачный звук и совместные работы. Обложка стала отдельным поводом для обсуждения.',
    image: '/media/albums/scally-milano-emotions.jpg',
    imageAlt: 'Официальная обложка альбома «Эмоции» Scally Milano', imagePosition: 'center',
    imageCredit: 'Обложка релиза', followTargets: ['MUSNEWS', 'Scally Milano'],
    reactions: [{ label: 'На повторе', count: 126 }, { label: 'Разобрали', count: 44 }, { label: 'Мимо', count: 19 }],
  },
  {
    id: 'release-nitrous', category: 'RELEASE', author: 'MUSNEWS', verified: true,
    time: 'В пятницу · Релизы', title: 'Don Toliver выпустил NITROUS',
    body: 'Свежий полноформатный релиз Don Toliver получил монохромную обложку с гоночным прототипом и уже доступен на стримингах.',
    image: '/media/albums/don-toliver-nitrous.jpg', imageAlt: 'Официальная обложка альбома NITROUS Don Toliver',
    imagePosition: 'center', imageCredit: 'Обложка релиза', followTargets: ['MUSNEWS', 'Don Toliver'],
    reactions: [{ label: 'Газ', count: 204 }, { label: 'Некстап', count: 61 }, { label: 'Надо время', count: 28 }],
  },
  {
    id: 'news-scally-cover', category: 'NEWS', author: 'ПУЛЬС СЦЕНЫ', verified: true,
    time: 'Сегодня · Новости', title: 'Обложка «Эмоций» — оммаж фотографии из послевоенной Чечни',
    body: 'В основе визуала — снимок Томаса Дворжака: девочка с воздушными шарами среди разрушений в Грозном, март 2002 года. Сравниваем оригинал и новую интерпретацию.',
    images: [
      { src: '/media/albums/scally-milano-emotions.jpg', alt: 'Обложка альбома «Эмоции» Scally Milano', label: 'ОБЛОЖКА' },
      { src: '/media/posts/images/thomas-dworzak-chechnya-balloons.jpg', alt: 'Фотография Томаса Дворжака с девочкой и воздушными шарами в послевоенном Грозном', label: 'ОРИГИНАЛ' },
    ],
    imageCredit: 'Фото справа: Thomas Dworzak, март 2002', followTargets: ['ПУЛЬС СЦЕНЫ', 'Scally Milano'],
    reactions: [{ label: 'Сильный образ', count: 91 }, { label: 'Спорно', count: 117 }, { label: 'Мимо', count: 23 }],
  },
  {
    id: 'news-viper', category: 'NEWS', author: '808 DAILY', verified: false,
    time: 'Сегодня · Новости', title: 'Viper снова вместе',
    body: 'Участники объединения объявили о воссоединении. Что именно готовит команда — новый материал или серия выступлений — узнаем совсем скоро.',
    followTargets: ['808 DAILY', 'Viper'],
    reactions: [{ label: 'Дождались', count: 184 }, { label: 'Легенды', count: 88 }, { label: 'Посмотрим', count: 36 }],
  },
  {
    id: 'post-shmani-sound', category: 'ANNOUNCEMENT', author: 'Шмани Саунд', verified: false,
    time: 'Сегодня · Анонсы', title: 'LILDRUGHILL в SIXSEVEN',
    body: 'Сохраняем афишу клубного выступления и дату.',
    image: '/media/events/lildrughill-sixseven-27-november.jpg', imageAlt: 'Афиша LILDRUGHILL в SIXSEVEN',
    imagePosition: 'center', imageFit: 'contain', followTargets: ['Шмани Саунд', 'LILDRUGHILL'],
    reactions: [{ label: 'Иду', count: 48 }, { label: 'Сохранить', count: 21 }],
  },
  {
    id: 'post-viper-world', category: 'NEWS', author: 'Вайпер Ворлд', verified: false,
    time: 'Сегодня · Новости', title: 'VIPERR снова в центре внимания',
    body: 'Следим за новыми совместными появлениями Kai Angel и 9mice.',
    image: '/media/artists/kai-angel.jpg', imageAlt: 'Kai Angel', imagePosition: 'center 30%',
    followTargets: ['Вайпер Ворлд', 'Kai Angel', '9mice'],
    reactions: [{ label: 'Ждём', count: 91 }, { label: 'Наконец-то', count: 57 }],
  },
  {
    id: 'post-autism-gang', category: 'ANNOUNCEMENT', author: 'Аутизм Генг', verified: false,
    time: 'Вчера · Анонсы', title: 'cardinparis — Москва',
    body: 'Love Is a Fetish Tour: московская дата и афиша.',
    image: '/media/events/cardinparis-moscow-29-november.jpg', imageAlt: 'Афиша CARDINPARIS в Москве',
    imagePosition: 'center', imageFit: 'contain', followTargets: ['Аутизм Генг', 'cardinparis'],
    reactions: [{ label: 'Буду', count: 39 }, { label: 'Любовь', count: 28 }],
  },
  {
    id: 'post-kai-angel', category: 'NEWS', author: 'Kai Angel', verified: true,
    time: 'Вчера · Новости', title: 'Kai Angel: новый визуальный период',
    body: 'Один кадр — без лишних объяснений.',
    image: '/media/artists/kai-angel.jpg', imageAlt: 'Портрет Kai Angel', imagePosition: 'center 28%',
    followTargets: ['Kai Angel'],
    reactions: [{ label: 'Сильно', count: 112 }, { label: 'Стиль', count: 76 }],
  },
  {
    id: 'news-9mice', category: 'NEWS', author: 'KOALA MEDIA', verified: false,
    time: 'Вчера · Новости', title: 'Новый образ 9mice разделил слушателей',
    body: 'Фанаты спорят о внешнем виде артиста: часть аудитории увидела развитие эстетики, другие — слишком буквальную провокацию.',
    image: '/media/artists/9mice-photo.jpg', imageAlt: '9mice идёт рядом с синим пикапом',
    imagePosition: 'center 44%', imageCredit: 'Фото из пользовательского брифа', followTargets: ['KOALA MEDIA', '9mice'],
    reactions: [{ label: 'Идёт', count: 73 }, { label: 'Верните как было', count: 52 }, { label: 'Главное музыка', count: 99 }],
  },
  {
    id: 'announcement-club-posters', category: 'ANNOUNCEMENT', author: 'MUSNEWS', verified: true,
    time: 'Сегодня · Анонсы', title: 'Три московские клубные афиши конца года',
    body: 'echotypes — 11 декабря в fābula HQ. В архиве афиши CARDINPARIS на 29 ноября и LILDRUGHILL в SIXSEVEN на 27 ноября.',
    image: '/media/events/echotypes-fabula-11-december.jpg', imageAlt: 'Афиша вечеринки echotypes 11 декабря в fābula HQ',
    imagePosition: 'center', imageFit: 'contain', imageCredit: 'Афиша организаторов', followTargets: ['MUSNEWS', 'cardinparis', 'LILDRUGHILL'],
    reactions: [{ label: 'Иду', count: 64 }, { label: 'С кем?', count: 27 }, { label: 'Сохранить дату', count: 41 }],
  },
];

export const events = [
  {
    id: 'echotypes-fabula', title: 'echotypes', date: '11 декабря', venue: 'fābula HQ', age: '16+ / после 23:00 — 18+',
    image: '/media/events/echotypes-fabula-11-december.jpg', imageAlt: 'Афиша echotypes с лайн-апом на 11 декабря',
    coordinates: [37.6788, 55.7556],
  },
  {
    id: 'lildrughill-sixseven', title: 'LILDRUGHILL', date: '27 ноября', venue: 'SIXSEVEN', age: '18+',
    image: '/media/events/lildrughill-sixseven-27-november.jpg', imageAlt: 'Афиша клубного выступления LILDRUGHILL 27 ноября в SIXSEVEN',
    coordinates: [37.5864, 55.8097],
  },
  {
    id: 'cardinparis-vinovnica', title: 'cardinparis', date: '29 ноября', venue: 'Виновница', age: '16+',
    image: '/media/events/cardinparis-moscow-29-november.jpg', imageAlt: 'Афиша московского концерта CARDINPARIS 29 ноября',
    coordinates: [37.6118, 55.7642],
  },
];

export const weeklyCharts = [
  {
    id: 'track', label: 'ТРЕК НЕДЕЛИ', title: 'Вирт', artist: 'Scally Milano feat. cardinparis',
    image: '/media/albums/scally-milano-emotions.jpg', imageAlt: 'Обложка альбома «Эмоции» Scally Milano',
  },
  {
    id: 'album', label: 'АЛЬБОМ НЕДЕЛИ', title: 'NITROUS', artist: 'Don Toliver',
    image: '/media/albums/don-toliver-nitrous.jpg', imageAlt: 'Обложка альбома NITROUS Don Toliver',
  },
];

export const artists = [
  { id: 'cardinparis', type: 'Артист', title: 'cardinparis', image: '/media/events/cardinparis-moscow-29-november.jpg', posts: 2 },
  { id: 'lildrughill', type: 'Артист', title: 'LILDRUGHILL', image: '/media/events/lildrughill-sixseven-27-november.jpg', posts: 2 },
  { id: 'scally-milano', type: 'Артист', title: 'Scally Milano', image: '/media/albums/scally-milano-emotions.jpg', posts: 2 },
  { id: '9mice', type: 'Артист', title: '9mice', image: '/media/artists/9mice-photo.jpg', posts: 1 },
  { id: 'kai-angel', type: 'Артист', title: 'Kai Angel', image: '/media/artists/kai-angel.jpg', posts: 1 },
];

export const communities = [
  { id: 'shmani-sound', type: 'Сообщество', title: 'Шмани Саунд', relation: 'фан-паблик LILDRUGHILL', posts: 2, accent: 'acid' },
  { id: 'viper-world', type: 'Сообщество', title: 'Вайпер Ворлд', relation: 'фан-паблик VIPERR', posts: 1, accent: 'ice' },
  { id: 'autism-gang', type: 'Сообщество', title: 'Аутизм Генг', relation: 'фан-паблик cardinparis', posts: 2, accent: 'hot' },
];

export const searchItems = [
  { id: 'scally-milano', type: 'Артист', title: 'Scally Milano', meta: 'рэп' },
  { id: 'don-toliver', type: 'Артист', title: 'Don Toliver', meta: 'hip-hop' },
  { id: '9mice', type: 'Артист', title: '9mice', meta: 'рэп' },
  { id: 'kai-angel', type: 'Артист', title: 'Kai Angel', meta: 'рэп' },
  { id: 'cardinparis', type: 'Артист', title: 'cardinparis', meta: 'Москва' },
  { id: 'lildrughill', type: 'Артист', title: 'LILDRUGHILL', meta: 'Москва' },
  { id: 'shmani-sound', type: 'Сообщество', title: 'Шмани Саунд', meta: 'фан-паблик LILDRUGHILL' },
  { id: 'viper-world', type: 'Сообщество', title: 'Вайпер Ворлд', meta: 'фан-паблик VIPERR' },
  { id: 'autism-gang', type: 'Сообщество', title: 'Аутизм Генг', meta: 'фан-паблик cardinparis' },
  { id: 'echotypes-fabula', type: 'Мероприятие', title: 'echotypes', meta: '11 декабря · fābula HQ' },
  { id: 'lildrughill-sixseven', type: 'Мероприятие', title: 'LILDRUGHILL', meta: '27 ноября · SIXSEVEN' },
  { id: 'cardinparis-vinovnica', type: 'Мероприятие', title: 'cardinparis', meta: '29 ноября · Виновница' },
];
