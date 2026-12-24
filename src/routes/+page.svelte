<script lang="ts">
	import { resolve } from '$app/paths';
	import TrainingCard from '../components/TrainingCard.svelte';
	import Icon from '../components/Icon.svelte';
	import {
		trainings,
		categories,
		categoryLabels,
		planLabels,
		trainingsByCategory,
		type Training
	} from '#lib/trainings';

	let activeCategory = $state('all');

	const filtered = $derived(trainingsByCategory(activeCategory));

	// Group trainings into 2-row x 2-column pages (4 cards each) for the horizontal scroller
	const slides = $derived.by(() => {
		const pages: Training[][] = [];
		for (let i = 0; i < filtered.length; i += 4) {
			pages.push(filtered.slice(i, i + 4));
		}
		return pages;
	});

	// This week focus: a Push / Pull / Legs split from the PPL plan, plus a Full Body session
	const weekFocusIds = ['ppl-1', 'ppl-2', 'ppl-3', 'full-body-1'];
	const weekFocus = weekFocusIds
		.map((id) => trainings.find((t) => t.id === id))
		.filter((t): t is Training => Boolean(t));

	const focusPatterns = ['push', 'pull', 'legs', 'full-body'] as const;
	type FocusPattern = (typeof focusPatterns)[number];

	let focusTab = $state<'week' | 'random'>('week');
	let randomFocus = $state<Training[]>([]);

	function patternOf(t: Training): FocusPattern | undefined {
		return t.categories.find((c): c is FocusPattern =>
			(focusPatterns as readonly string[]).includes(c)
		);
	}

	function focusLabel(t: Training) {
		const pattern = patternOf(t);
		return pattern ? categoryLabels[pattern] : planLabels[t.plan];
	}

	/** Picks one random training for each movement pattern (push, pull, legs, full body). */
	function rollRandomFocus() {
		randomFocus = focusPatterns.map((pattern) => {
			const pool = trainings.filter((t) => patternOf(t) === pattern);
			return pool[Math.floor(Math.random() * pool.length)];
		});
	}

	function selectFocusTab(tab: 'week' | 'random') {
		if (tab === 'random') rollRandomFocus();
		focusTab = tab;
	}

	const focusItems = $derived(focusTab === 'week' ? weekFocus : randomFocus);

	function totalSets(t: Training) {
		return t.exercises.reduce((sum, e) => sum + e.sets, 0);
	}
</script>

<svelte:head>
	<title>Catálogo de Treinos — App de Treino</title>
</svelte:head>

<div class="page">
	<h1 class="sr-only">Catálogo de Treinos</h1>
	<header class="page-header" aria-hidden="true"></header>

	<div class="page-content">
		<section class="promo" aria-label="Destaques de treino">
			<div class="focus-tabs" role="tablist" aria-label="Foco da semana e treino aleatório">
				<button
					type="button"
					role="tab"
					id="focus-tab-week"
					class="focus-tab {focusTab === 'week' ? 'active' : ''}"
					aria-selected={focusTab === 'week'}
					aria-controls="focus-panel"
					onclick={() => selectFocusTab('week')}
				>
					Foco da semana
				</button>
				<button
					type="button"
					role="tab"
					id="focus-tab-random"
					class="focus-tab {focusTab === 'random' ? 'active' : ''}"
					aria-selected={focusTab === 'random'}
					aria-controls="focus-panel"
					onclick={() => selectFocusTab('random')}
				>
					Treino aleatório
				</button>
			</div>
			<div
				class="week-list"
				id="focus-panel"
				role="tabpanel"
				aria-labelledby={focusTab === 'week' ? 'focus-tab-week' : 'focus-tab-random'}
			>
				{#each focusItems as training (training.id)}
					<a class="week-item" href={resolve('/training/[id]', { id: training.id })}>
						<span class="week-icon {training.difficulty}"
							><Icon name="dumbbell" size={18} /></span
						>
						<span class="week-text">
							<span class="week-title">{training.title}</span>
							<span class="week-pattern">{focusLabel(training)}</span>
							<span class="week-meta">
								{training.exercises.length} exercícios &middot; {totalSets(training)} séries
							</span>
						</span>
					</a>
				{/each}
			</div>
		</section>

		<section class="section" id="categories">
			<div class="section-head">
				<h2>Categorias</h2>
			</div>
			<div class="category-row">
				{#each categories as cat}
					<button
						class="category-chip {activeCategory === cat.id ? 'active' : ''}"
						onclick={() => (activeCategory = cat.id)}
					>
						{cat.label}
					</button>
				{/each}
			</div>
		</section>

		<section class="section" id="trainings">
			<div class="section-head">
				<h2>Todos os treinos</h2>
				<span class="count">{filtered.length}</span>
			</div>

			{#if filtered.length > 0}
				<div class="training-scroller">
					{#each slides as slide, i}
						<div class="training-slide" aria-label={`Página de treinos ${i + 1} de ${slides.length}`}>
							{#each slide as training (training.id)}
								<TrainingCard {training} />
							{/each}
						</div>
					{/each}
				</div>
			{:else}
				<p class="empty">Nenhum treino encontrado para a sua busca.</p>
			{/if}
		</section>
	</div>
</div>

<style>
	.page {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		background:
			radial-gradient(900px 420px at 50% -120px, #ffffff 0%, rgba(255, 255, 255, 0) 70%),
			var(--bg);
	}

	/* Slim coral accent bar */
	.page-header {
		height: 4px;
		background: var(--primary);
		flex-shrink: 0;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.page-content {
		flex: 1;
		width: 100%;
		max-width: var(--shell-max);
		margin: 0 auto;
		padding: 20px 16px 40px;
		position: relative;
	}

	/* Promo banner */
	.promo {
		background: linear-gradient(135deg, var(--coral-1) 0%, var(--coral-2) 100%);
		border-radius: var(--radius-card);
		padding: 22px;
		margin-bottom: 26px;
		box-shadow: var(--shadow-card);
	}

	/* Tabs: Foco da semana / Treino aleatório */
	.focus-tabs {
		display: flex;
		gap: 4px;
		padding: 4px;
		margin-bottom: 16px;
		border-radius: var(--radius-pill);
		background: rgba(255, 255, 255, 0.28);
	}

	.focus-tab {
		flex: 1;
		min-width: 0;
		border: none;
		border-radius: var(--radius-pill);
		background: transparent;
		color: #2b160f;
		padding: 9px 8px;
		font-size: 13px;
		font-weight: 700;
		line-height: 1.2;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background 0.15s ease,
			box-shadow 0.15s ease;
	}

	.focus-tab:hover {
		background: rgba(255, 255, 255, 0.3);
	}

	.focus-tab.active {
		background: var(--surface);
		box-shadow: var(--shadow-soft);
	}

	.focus-tab:focus-visible {
		outline: 2px solid #2b160f;
		outline-offset: 2px;
	}

	/* This week focus: 2x2 grid (four trainings) */
	.week-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}

	.week-item {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		background: var(--surface);
		border: 1px solid rgba(24, 24, 27, 0.06);
		border-radius: 14px;
		padding: 12px;
		color: inherit;
		text-decoration: none;
		transition: transform 0.15s ease;
	}

	.week-item:hover {
		transform: translateY(-1px);
	}

	.week-item:focus-visible {
		outline: 2px solid #2b160f;
		outline-offset: 2px;
	}

	.week-icon {
		width: 32px;
		height: 32px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 10px;
	}

	.week-icon.iniciante {
		background: var(--green-light);
		color: var(--green-dark);
	}

	.week-icon.intermediario {
		background: var(--yellow-light);
		color: var(--yellow-dark);
	}

	.week-icon.avancado {
		background: var(--red-light);
		color: var(--red-dark);
	}

	.week-text {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.week-title {
		font-size: 13px;
		font-weight: 600;
		color: var(--text);
		line-height: 1.2;
	}

	.week-pattern {
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--primary-dark);
	}

	.week-meta {
		font-size: 10.5px;
		line-height: 1.35;
		color: var(--muted);
	}

	/* Sections */
	.section {
		margin-bottom: 26px;
		scroll-margin-top: 12px;
	}

	.section-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 14px;
	}

	.section-head h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		color: var(--text);
	}

	.count {
		font-size: 12px;
		font-weight: 700;
		color: var(--primary-dark);
		background: var(--primary-light);
		padding: 3px 10px;
		border-radius: var(--radius-pill);
	}

	/* Category chips */
	.category-row {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.category-chip {
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		border-radius: var(--radius-pill);
		padding: 8px 14px;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.category-chip:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	.category-chip.active {
		background: var(--primary);
		border-color: var(--primary);
		color: #2b160f;
	}

	/* Training scroller: horizontal slides, each a 2x2 grid */
	.training-scroller {
		display: flex;
		gap: 12px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
		padding-bottom: 4px;
	}

	.training-scroller::-webkit-scrollbar {
		display: none;
	}

	.training-slide {
		flex: 0 0 100%;
		scroll-snap-align: start;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.empty {
		text-align: center;
		padding: 40px 20px;
		color: var(--muted);
		font-size: 14px;
	}

	/* Larger screens: a touch more room */
	@media (min-width: 520px) {
		.page-content {
			padding: 24px 20px 40px;
		}
	}

	/* Wide screens */
	@media (min-width: 960px) {
		.page-content {
			max-width: 920px;
		}
	}
</style>
