export type PlanId = 'full-body' | 'peitoral' | 'superior' | 'costa' | 'ppl' | 'ombro' | 'perna';

/** Movement pattern (idea 1) */
export type PatternId = 'push' | 'pull' | 'legs' | 'full-body';

/** Session volume (idea 3) */
export type VolumeId = 'light' | 'moderate' | 'heavy';

/** Split family (idea 5) */
export type FamilyId = 'full-body' | 'upper-body' | 'ppl' | 'body-part';

export type CategoryId = PatternId | VolumeId | FamilyId;

export type Muscle = 'Perna' | 'Costa' | 'Peito' | 'Ombro' | 'Tríceps' | 'Bíceps';

export interface Exercise {
	muscle: Muscle;
	sets: number;
}

interface RawTraining {
	id: string;
	title: string;
	plan: PlanId;
	option: number;
	exercises: Exercise[];
}

export type DifficultyId = 'iniciante' | 'intermediario' | 'avancado';

export const difficultyLabels: Record<DifficultyId, string> = {
	iniciante: 'Iniciante',
	intermediario: 'Intermediário',
	avancado: 'Avançado'
};

/** Difficulty follows session volume: few sets = beginner, many sets = advanced. */
export function difficultyFor(totalSets: number): DifficultyId {
	return totalSets <= 18 ? 'iniciante' : totalSets <= 24 ? 'intermediario' : 'avancado';
}

export interface Training extends RawTraining {
	categories: CategoryId[];
	difficulty: DifficultyId;
}

export const planLabels: Record<PlanId, string> = {
	'full-body': 'Full Body',
	peitoral: 'Peitoral',
	superior: 'Superior',
	costa: 'Costa',
	ppl: 'PPL',
	ombro: 'Ombro',
	perna: 'Perna'
};

export const categoryLabels: Record<CategoryId, string> = {
	// Movement pattern
	push: 'Push',
	pull: 'Pull',
	legs: 'Legs',
	'full-body': 'Full Body',
	// Volume
	light: 'Light',
	moderate: 'Moderate',
	heavy: 'Heavy',
	// Split family
	'upper-body': 'Upper Body',
	ppl: 'PPL',
	'body-part': 'Body-part'
};

function ex(rows: [Muscle, number][]): Exercise[] {
	return rows.map(([muscle, sets]) => ({ muscle, sets }));
}

const rawTrainings: RawTraining[] = [
	// ---- Full Body
	{
		id: 'full-body-1',
		title: 'Orion',
		plan: 'full-body',
		option: 1,
		exercises: ex([
			['Perna', 5],
			['Costa', 5],
			['Peito', 5],
			['Costa', 5]
		])
	},
	{
		id: 'full-body-2',
		title: 'Hercules',
		plan: 'full-body',
		option: 2,
		exercises: ex([
			['Perna', 5],
			['Costa', 5],
			['Ombro', 5],
			['Perna', 5]
		])
	},
	{
		id: 'full-body-3',
		title: 'Ursa Major',
		plan: 'full-body',
		option: 3,
		exercises: ex([
			['Perna', 5],
			['Perna', 5],
			['Peito', 5],
			['Peito', 5],
			['Costa', 5],
			['Costa', 5],
			['Ombro', 3],
			['Ombro', 3]
		])
	},

	// ---- Peitoral
	{
		id: 'peitoral-1',
		title: 'Leo',
		plan: 'peitoral',
		option: 1,
		exercises: ex([
			['Perna', 4],
			['Peito', 5],
			['Ombro', 5],
			['Costa', 4]
		])
	},
	{
		id: 'peitoral-2',
		title: 'Taurus',
		plan: 'peitoral',
		option: 2,
		exercises: ex([
			['Peito', 4],
			['Ombro', 3],
			['Costa', 3],
			['Tríceps', 4]
		])
	},
	{
		id: 'peitoral-3',
		title: 'Pegasus',
		plan: 'peitoral',
		option: 3,
		exercises: ex([
			['Peito', 5],
			['Peito', 5],
			['Costa', 5],
			['Costa', 5],
			['Ombro', 3],
			['Costa', 3],
			['Tríceps', 4]
		])
	},
	{
		id: 'peitoral-4',
		title: 'Tucana',
		plan: 'peitoral',
		option: 4,
		exercises: ex([
			['Perna', 3],
			['Peito', 3],
			['Peito', 3],
			['Peito', 2]
		])
	},

	// ---- Superior
	{
		id: 'superior-1',
		title: 'Aquila',
		plan: 'superior',
		option: 1,
		exercises: ex([
			['Tríceps', 4],
			['Ombro', 4],
			['Peito', 4],
			['Costa', 4],
			['Ombro', 3],
			['Perna', 3],
			['Tríceps', 4],
			['Tríceps', 4]
		])
	},
	{
		id: 'superior-2',
		title: 'Cygnus',
		plan: 'superior',
		option: 2,
		exercises: ex([
			['Perna', 3],
			['Costa', 4],
			['Costa', 4],
			['Perna', 4],
			['Costa', 4],
			['Ombro', 4],
			['Bíceps', 3]
		])
	},
	{
		id: 'superior-3',
		title: 'Gemini',
		plan: 'superior',
		option: 3,
		exercises: ex([
			['Tríceps', 4],
			['Costa', 4],
			['Peito', 4],
			['Ombro', 3],
			['Ombro', 3],
			['Tríceps', 3],
			['Tríceps', 3],
			['Tríceps', 3]
		])
	},
	{
		id: 'superior-4',
		title: 'Perseus',
		plan: 'superior',
		option: 4,
		exercises: ex([
			['Perna', 4],
			['Costa', 3],
			['Costa', 3],
			['Costa', 3],
			['Costa', 3],
			['Costa', 3],
			['Bíceps', 4]
		])
	},
	{
		id: 'superior-5',
		title: 'Pavo',
		plan: 'superior',
		option: 5,
		exercises: ex([
			['Tríceps', 3],
			['Bíceps', 4],
			['Tríceps', 3]
		])
	},

	// ---- Costa
	{
		id: 'costa-1',
		title: 'Draco',
		plan: 'costa',
		option: 1,
		exercises: ex([
			['Perna', 4],
			['Peito', 4],
			['Costa', 3],
			['Costa', 3],
			['Costa', 3]
		])
	},
	{
		id: 'costa-2',
		title: 'Hydra',
		plan: 'costa',
		option: 2,
		exercises: ex([
			['Costa', 4],
			['Costa', 4],
			['Bíceps', 4],
			['Costa', 4],
			['Bíceps', 4],
			['Bíceps', 4]
		])
	},
	{
		id: 'costa-3',
		title: 'Cepheus',
		plan: 'costa',
		option: 3,
		exercises: ex([
			['Costa', 4],
			['Peito', 3],
			['Peito', 3],
			['Ombro', 4],
			['Costa', 4]
		])
	},
	{
		id: 'costa-4',
		title: 'Delphinus',
		plan: 'costa',
		option: 4,
		exercises: ex([
			['Costa', 4],
			['Costa', 4],
			['Perna', 3],
			['Perna', 3],
			['Costa', 4],
			['Bíceps', 4]
		])
	},
	{
		id: 'costa-5',
		title: 'Corvus',
		plan: 'costa',
		option: 5,
		exercises: ex([
			['Perna', 4],
			['Costa', 5],
			['Ombro', 4],
			['Costa', 5]
		])
	},
	{
		id: 'costa-6',
		title: 'Dorado',
		plan: 'costa',
		option: 6,
		exercises: ex([
			['Costa', 3],
			['Costa', 2],
			['Costa', 3],
			['Costa', 4]
		])
	},
	{
		id: 'costa-7',
		title: 'Volans',
		plan: 'costa',
		option: 7,
		exercises: ex([
			['Perna', 3],
			['Costa', 2],
			['Ombro', 4],
			['Costa', 4]
		])
	},

	// ---- PPL
	{
		id: 'ppl-1',
		title: 'Phoenix',
		plan: 'ppl',
		option: 1,
		exercises: ex([
			['Peito', 4],
			['Peito', 4],
			['Ombro', 4],
			['Ombro', 5],
			['Tríceps', 5]
		])
	},
	{
		id: 'ppl-2',
		title: 'Lyra',
		plan: 'ppl',
		option: 2,
		exercises: ex([
			['Costa', 5],
			['Costa', 5],
			['Costa', 4],
			['Costa', 4]
		])
	},
	{
		id: 'ppl-3',
		title: 'Carina',
		plan: 'ppl',
		option: 3,
		exercises: ex([
			['Perna', 5],
			['Perna', 5],
			['Perna', 4],
			['Costa', 4]
		])
	},

	// ---- Ombro
	{
		id: 'ombro-1',
		title: 'Cassiopeia',
		plan: 'ombro',
		option: 1,
		exercises: ex([
			['Perna', 7],
			['Peito', 7],
			['Ombro', 4],
			['Ombro', 3],
			['Tríceps', 3]
		])
	},
	{
		id: 'ombro-2',
		title: 'Andromeda',
		plan: 'ombro',
		option: 2,
		exercises: ex([
			['Costa', 4],
			['Costa', 4],
			['Costa', 4],
			['Costa', 4],
			['Ombro', 4],
			['Ombro', 3],
			['Bíceps', 3]
		])
	},
	{
		id: 'ombro-3',
		title: 'Aries',
		plan: 'ombro',
		option: 3,
		exercises: ex([
			['Peito', 3],
			['Perna', 3],
			['Ombro', 4],
			['Ombro', 3],
			['Ombro', 3],
			['Ombro', 3]
		])
	},
	{
		id: 'ombro-4',
		title: 'Scorpius',
		plan: 'ombro',
		option: 4,
		exercises: ex([
			['Costa', 7],
			['Costa', 4],
			['Costa', 4],
			['Ombro', 4],
			['Ombro', 3],
			['Bíceps', 3]
		])
	},
	{
		id: 'ombro-5',
		title: 'Ophiuchus',
		plan: 'ombro',
		option: 5,
		exercises: ex([
			['Perna', 4],
			['Ombro', 5],
			['Costa', 4],
			['Ombro', 5]
		])
	},

	// ---- Perna
	{
		id: 'perna-1',
		title: 'Centaurus',
		plan: 'perna',
		option: 1,
		exercises: ex([
			['Perna', 7],
			['Peito', 7],
			['Perna', 4],
			['Perna', 3],
			['Tríceps', 3]
		])
	},
	{
		id: 'perna-2',
		title: 'Sagittarius',
		plan: 'perna',
		option: 2,
		exercises: ex([
			['Costa', 4],
			['Costa', 4],
			['Costa', 4],
			['Costa', 4],
			['Perna', 4],
			['Perna', 3],
			['Bíceps', 3]
		])
	},
	{
		id: 'perna-3',
		title: 'Virgo',
		plan: 'perna',
		option: 3,
		exercises: ex([
			['Peito', 3],
			['Perna', 3],
			['Ombro', 3],
			['Perna', 4],
			['Perna', 3],
			['Perna', 3],
			['Perna', 3]
		])
	},
	{
		id: 'perna-4',
		title: 'Ursa Minor',
		plan: 'perna',
		option: 4,
		exercises: ex([
			['Costa', 7],
			['Costa', 4],
			['Costa', 4],
			['Perna', 4],
			['Perna', 3],
			['Bíceps', 3]
		])
	},
	{
		id: 'perna-5',
		title: 'Lupus',
		plan: 'perna',
		option: 5,
		exercises: ex([
			['Perna', 7],
			['Ombro', 7],
			['Perna', 4],
			['Perna', 3],
			['Ombro', 3]
		])
	},
	{
		id: 'perna-6',
		title: 'Vela',
		plan: 'perna',
		option: 6,
		exercises: ex([
			['Perna', 3],
			['Peito', 3],
			['Ombro', 3],
			['Ombro', 3],
			['Perna', 4]
		])
	},

	// ---- Custom (A–E)
	{
		id: 'treino-a',
		title: 'Libra',
		plan: 'full-body',
		option: 4,
		exercises: ex([
			['Perna', 3],
			['Perna', 3],
			['Ombro', 4],
			['Peito', 4],
			['Costa', 3]
		])
	},
	{
		id: 'treino-b',
		title: 'Aquarius',
		plan: 'superior',
		option: 6,
		exercises: ex([
			['Ombro', 3],
			['Peito', 3],
			['Ombro', 3],
			['Peito', 3],
			['Tríceps', 4],
			['Tríceps', 4]
		])
	},
	{
		id: 'treino-c',
		title: 'Serpens',
		plan: 'full-body',
		option: 5,
		exercises: ex([
			['Perna', 3],
			['Ombro', 4],
			['Peito', 3],
			['Costa', 4],
			['Ombro', 4],
			['Peito', 3],
			['Ombro', 4],
			['Peito', 3]
		])
	},
	{
		id: 'treino-d',
		title: 'Capricornus',
		plan: 'full-body',
		option: 6,
		exercises: ex([
			['Costa', 5],
			['Ombro', 5],
			['Peito', 5],
			['Perna', 5],
			['Perna', 5]
		])
	},
	{
		id: 'treino-e',
		title: 'Monoceros',
		plan: 'perna',
		option: 7,
		exercises: ex([
			['Perna', 5],
			['Perna', 5],
			['Perna', 4],
			['Perna', 4],
			['Perna', 5]
		])
	}
];

const PATTERN_BY_MUSCLE: Record<Muscle, 'push' | 'pull' | 'legs'> = {
	Peito: 'push',
	Ombro: 'push',
	Tríceps: 'push',
	Costa: 'pull',
	Bíceps: 'pull',
	Perna: 'legs'
};

const FAMILY_BY_PLAN: Record<PlanId, FamilyId> = {
	'full-body': 'full-body',
	peitoral: 'body-part',
	superior: 'upper-body',
	costa: 'body-part',
	ppl: 'ppl',
	ombro: 'body-part',
	perna: 'body-part'
};

function classify(t: RawTraining): CategoryId[] {
	const totals = { push: 0, pull: 0, legs: 0 };
	let totalSets = 0;
	for (const e of t.exercises) {
		totals[PATTERN_BY_MUSCLE[e.muscle]] += e.sets;
		totalSets += e.sets;
	}

	// Idea 1: movement pattern — Full Body plan stays Full Body, otherwise the dominant pattern wins
	let pattern: PatternId;
	if (t.plan === 'full-body') pattern = 'full-body';
	else if (totals.legs >= totals.push && totals.legs >= totals.pull) pattern = 'legs';
	else if (totals.pull >= totals.push) pattern = 'pull';
	else pattern = 'push';

	// Idea 3: session volume
	const volume: VolumeId = totalSets <= 18 ? 'light' : totalSets <= 24 ? 'moderate' : 'heavy';

	// Idea 5: split family
	const family = FAMILY_BY_PLAN[t.plan];

	return [...new Set<CategoryId>([pattern, volume, family])];
}

export const trainings: Training[] = rawTrainings.map((t) => ({
	...t,
	categories: classify(t),
	difficulty: difficultyFor(t.exercises.reduce((sum, e) => sum + e.sets, 0))
}));

export function getTraining(id: string) {
	return trainings.find((t) => t.id === id);
}

export function trainingsByCategory(category: string) {
	if (category === 'all') return trainings;
	return trainings.filter((t) => (t.categories as string[]).includes(category));
}

export const categories: { id: 'all' | CategoryId; label: string }[] = [
	{ id: 'all', label: 'All' },
	...(Object.keys(categoryLabels) as CategoryId[]).map((id) => ({ id, label: categoryLabels[id] }))
];
