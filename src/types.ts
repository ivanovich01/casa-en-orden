export type Family = {
  id: string;
  name: string;
  inviteCode: string;
  memberUids: string[];
  createdBy: string;
};

export type Member = {
  id: string;
  name: string;
  color: string;
  /** uid del usuario que usa este perfil, o null si aún no tiene móvil */
  uid: string | null;
  order: number;
};

export type Task = {
  id: string;
  title: string;
  memberId: string;
  /** días de la semana: 0 = lunes ... 6 = domingo */
  days: number[];
  /** si es mensual, el día del mes (1-31); en ese caso days está vacío */
  monthDay: number | null;
  /** fecha concreta YYYY-MM-DD para tareas de una sola vez */
  onceDate: string | null;
  time: string; // "HH:MM"
  alarm: boolean;
  createdBy: string;
};

export type Completion = { id: string; taskId: string; date: string; doneBy: string };

export type Meal = { id: string; date: string; slot: 'comida' | 'cena'; dish: string };

export type Recipe = {
  id: string;
  name: string;
  minutes: number | null;
  servings: number | null;
  /** texto antiguo (una línea por ingrediente); se mantiene por compatibilidad */
  ingredients: string;
  /** lista de ingredientes (versión 3) */
  ingredientList?: string[];
  steps: string;
  memberId: string;
};

export type ShopItem = {
  id: string;
  name: string;
  have: boolean;
  byMemberId: string;
  updatedAt: number;
};

export type PersonalAlarm = {
  id: string;
  title: string;
  time: string;
  days: number[];
  on: boolean;
};
