import type { Task } from '../types';

export const DAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** 0 = lunes ... 6 = domingo */
export function weekdayIndex(d: Date) {
  return (d.getDay() + 6) % 7;
}

export function dateKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function startOfWeek(d: Date) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(r, -weekdayIndex(r));
}

export function sameDay(a: Date, b: Date) {
  return dateKey(a) === dateKey(b);
}

export function longDate(d: Date) {
  return `${DAY_NAMES[weekdayIndex(d)]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

export function toMinutes(t: string) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function taskOccursOn(task: Task, d: Date) {
  if (task.onceDate) return task.onceDate === dateKey(d);
  if (task.monthDay) return d.getDate() === task.monthDay;
  return task.days.includes(weekdayIndex(d));
}

export function tasksOn(tasks: Task[], d: Date) {
  return tasks.filter((t) => taskOccursOn(t, d)).sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

/** Cuadrícula del mes empezando en lunes; null = hueco vacío */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const cells: (Date | null)[] = Array(weekdayIndex(first)).fill(null);
  const days = new Date(year, month + 1, 0).getDate();
  for (let i = 1; i <= days; i++) cells.push(new Date(year, month, i));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function describeRepeat(task: Task) {
  if (task.onceDate) {
    const d = fromKey(task.onceDate);
    return `Solo el ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  }
  if (task.monthDay) return `El día ${task.monthDay} de cada mes`;
  if (task.days.length === 7) return 'Todos los días';
  if (task.days.length === 5 && [0, 1, 2, 3, 4].every((x) => task.days.includes(x))) return 'De lunes a viernes';
  return task.days
    .slice()
    .sort()
    .map((x) => DAY_NAMES[x].toLowerCase())
    .join(', ');
}
