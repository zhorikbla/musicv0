export const attendanceStatusLabels = {
  INTERESTED: 'Интересует',
  GOING: 'Я иду',
  ATTENDED: 'Посещено',
};

export const eventStatusLabels = {
  SCHEDULED: 'Запланировано',
  POSTPONED: 'Перенесено',
  CANCELLED: 'Отменено',
  COMPLETED: 'Завершено',
};

export function attendanceStatusLabel(status) {
  return attendanceStatusLabels[status] || status;
}

export function eventStatusLabel(status) {
  return eventStatusLabels[status] || status;
}
