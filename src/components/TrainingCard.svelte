<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import { difficultyLabels, planLabels, type Training } from '#lib/trainings';

	let { training }: { training: Training } = $props();

	const totalSets = $derived(training.exercises.reduce((sum, e) => sum + e.sets, 0));
	const muscles = $derived([...new Set(training.exercises.map((e) => e.muscle))].join(' · '));
</script>

<a class="card-link" href={resolve('/training/[id]', { id: training.id })}>
	<article class="card">
		<div class="card-top">
			<div class="card-icon {training.plan}">
				<Icon name="dumbbell" size={20} />
			</div>
			<span class="option-pill">{planLabels[training.plan]}</span>
		</div>

		<h3 class="card-title">{training.title}</h3>
		<p class="card-desc">{muscles}</p>

		<div class="card-meta">
			<span class="meta">
				<Icon name="grid" size={14} />
				{training.exercises.length} exercícios
			</span>
			<span class="meta">
				<Icon name="layers" size={14} />
				{totalSets} séries
			</span>
			<span class="difficulty {training.difficulty}">{difficultyLabels[training.difficulty]}</span>
		</div>
	</article>
</a>

<style>
	.card-link {
		display: block;
		height: 100%;
		min-width: 0;
		color: inherit;
		text-decoration: none;
		border-radius: 18px;
		transition: transform 0.15s ease;
	}

	.card-link:hover {
		transform: translateY(-2px);
	}

	.card-link:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		background: var(--surface);
		border-radius: 18px;
		padding: 14px;
		box-shadow: var(--shadow-card);
		min-width: 0;
		height: 100%;
	}

	.card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
	}

	.card-icon {
		flex-shrink: 0;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		display: grid;
		place-items: center;
		line-height: 1;
	}

	.card-icon.full-body,
	.card-icon.ppl {
		background: var(--primary-light);
		color: #a67c00;
	}

	.card-icon.peitoral,
	.card-icon.perna {
		background: var(--red-light);
		color: #be123c;
	}

	.card-icon.superior,
	.card-icon.ombro {
		background: var(--green-light);
		color: #15803d;
	}

	.card-icon.costa {
		background: var(--yellow-light);
		color: #a16207;
	}

	.card-title {
		margin: 0;
		font-size: 14px;
		font-weight: 600;
		color: var(--text);
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.option-pill {
		flex-shrink: 0;
		font-size: 9px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		padding: 3px 7px;
		border-radius: var(--radius-pill);
		background: var(--yellow-light);
		color: #a16207;
	}

	.card-desc {
		margin: 0;
		font-size: 11.5px;
		line-height: 1.4;
		color: var(--muted);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card-meta {
		margin-top: auto;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.meta {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 11px;
		font-weight: 600;
		color: var(--text);
	}

	.meta :global(svg) {
		color: var(--primary-dark);
	}

	.difficulty {
		margin-left: auto;
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		padding: 3px 8px;
		border-radius: var(--radius-pill);
	}

	.difficulty.iniciante {
		background: var(--green-light);
		color: #15803d;
	}

	.difficulty.intermediario {
		background: var(--primary-light);
		color: #5c4300;
	}

	.difficulty.avancado {
		background: var(--red-light);
		color: #be123c;
	}

	/* Wide screens: cells are roomier, scale the card up a touch */
	@media (min-width: 960px) {
		.card {
			padding: 16px;
			gap: 10px;
		}

		.card-icon {
			width: 46px;
			height: 46px;
			border-radius: 14px;
		}

		.card-title {
			font-size: 16px;
		}

		.option-pill {
			font-size: 10px;
			padding: 3px 8px;
		}

		.card-desc {
			font-size: 12.5px;
		}

		.meta {
			font-size: 12px;
		}
	}
</style>
