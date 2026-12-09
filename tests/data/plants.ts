import { daysAgo, TODAY } from './dates';

export type Plant = {
  id: string;
  name: string;
  latin: string;
  room: string;
  waterFreq: number;
  lastWatered: string;
  fertEnabled: boolean;
  fertFreq: number;
  lastFertilized: string;
  instructions: string;
  /** English version (LC-001): optional fields. */
  nameEn?: string;
  instructionsEn?: string;
};

let plantCounter = 0;

/**
 * Plant factory. By default everything is "fresh" (watered and fertilized today).
 * Override only what matters for the test.
 */
export function makePlant(overrides: Partial<Plant> = {}): Plant {
  plantCounter += 1;
  return {
    id: `p_test${plantCounter}`,
    name: `Рослина ${plantCounter}`,
    latin: '',
    room: '',
    waterFreq: 7,
    lastWatered: TODAY,
    fertEnabled: true,
    fertFreq: 30,
    lastFertilized: TODAY,
    instructions: '',
    ...overrides,
  };
}

/** Needs watering: last watered 14 days ago (interval 7). */
export function thirstyPlant(overrides: Partial<Plant> = {}): Plant {
  return makePlant({ lastWatered: daysAgo(14), ...overrides });
}

/** Needs fertilizer: last fertilized 45 days ago (interval 30). */
export function hungryPlant(overrides: Partial<Plant> = {}): Plant {
  return makePlant({ lastFertilized: daysAgo(45), ...overrides });
}

/** Three fresh plants, in this order: Алоє, Бегонія, Каланхое. */
export function threePlants(): Plant[] {
  return [makePlant({ name: 'Алоє' }), makePlant({ name: 'Бегонія' }), makePlant({ name: 'Каланхое' })];
}

/** Монстера with an English name and instructions (localized content, LC-*). */
export function monsteraWithEnglish(overrides: Partial<Plant> = {}): Plant {
  return makePlant({
    name: 'Монстера',
    instructions: 'Поливати після підсихання ґрунту',
    nameEn: 'Monstera',
    instructionsEn: 'Water when the soil is dry',
    ...overrides,
  });
}

/** Last watered date of the plants in thirstyTrio(): 10 days ago, so all three need water. */
export const TRIO_LAST_WATERED = daysAgo(10);

/** Three plants that all need water, in this order: Ліна, Мона, Нора (bulk actions). */
export function thirstyTrio(): Plant[] {
  return ['Ліна', 'Мона', 'Нора'].map((name) => makePlant({ name, lastWatered: TRIO_LAST_WATERED }));
}

/** One plant per status group (filters): Свіжа (watered, fertilized), Спрагла (needs water), Без добрива (fertilizer off). */
export function oneOfEachStatus(): Plant[] {
  return [
    makePlant({ name: 'Свіжа' }),
    makePlant({ name: 'Спрагла', lastWatered: daysAgo(10) }),
    makePlant({ name: 'Без добрива', fertEnabled: false }),
  ];
}
