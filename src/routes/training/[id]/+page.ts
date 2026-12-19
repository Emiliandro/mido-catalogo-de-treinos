import { error } from '@sveltejs/kit';
import { getTraining, trainings } from '#lib/trainings';

export const prerender = true;

/** Prerender one page per training so static hosting (GitHub Pages) works. */
export function entries() {
	return trainings.map((training) => ({ id: training.id }));
}

export function load({ params }) {
	const training = getTraining(params.id);
	if (!training) {
		error(404, 'Treino não encontrado');
	}
	return { training };
}
