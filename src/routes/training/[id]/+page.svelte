<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Icon from '../../../components/Icon.svelte';
	import { difficultyLabels, planLabels } from '#lib/trainings';

	let { data }: PageProps = $props();

	const training = $derived(data.training);

	const totalSets = $derived(training.exercises.reduce((sum, e) => sum + e.sets, 0));
	const muscleGroups = $derived([...new Set(training.exercises.map((e) => e.muscle))]);

	/** Completed sets per exercise — each '+' tap marks one more set as done. */
	let doneSets = $state<number[]>(data.training.exercises.map(() => 0));
	const setsDone = $derived(doneSets.reduce((sum, n) => sum + n, 0));
	const progressPct = $derived(totalSets ? (setsDone / totalSets) * 100 : 0);
	const allDone = $derived(totalSets > 0 && setsDone === totalSets);

	const restOptions = [15, 30, 45, 60, 90] as const;
	let restDuration = $state<number>(60);
	let restRemaining = $state(0);
	let restTimer: ReturnType<typeof setInterval> | undefined;
	const restRunning = $derived(restRemaining > 0);
	const restPct = $derived(restDuration ? (restRemaining / restDuration) * 100 : 0);
	const restLabel = $derived(
		`${Math.floor(restRemaining / 60)}:${String(restRemaining % 60).padStart(2, '0')}`
	);

	function stopRestTimer() {
		if (restTimer !== undefined) {
			clearInterval(restTimer);
			restTimer = undefined;
		}
	}

	/** Starts (or restarts) the rest countdown for the selected duration. */
	function startRestTimer() {
		stopRestTimer();
		restRemaining = restDuration;
		restTimer = setInterval(() => {
			restRemaining -= 1;
			if (restRemaining <= 0) {
				restRemaining = 0;
				stopRestTimer();
				navigator.vibrate?.(200);
			}
		}, 1000);
	}

	function cancelRestTimer() {
		stopRestTimer();
		restRemaining = 0;
	}

	function addSet(exerciseIndex: number) {
		const before = doneSets[exerciseIndex];
		doneSets[exerciseIndex] = Math.min(training.exercises[exerciseIndex].sets, before + 1);
		// A completed set automatically starts the rest timer (unless that was the last set overall)
		if (doneSets[exerciseIndex] > before && !allDone) startRestTimer();
	}

	function removeSet(exerciseIndex: number) {
		doneSets[exerciseIndex] = Math.max(0, doneSets[exerciseIndex] - 1);
	}

	function resetChecklist() {
		doneSets = training.exercises.map(() => 0);
		cancelRestTimer();
	}

	function startWorkout() {
		resetChecklist();
		document.getElementById('exercises')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		document.querySelector<HTMLButtonElement>('.stepper-btn.plus')?.focus({ preventScroll: true });
	}

	$effect(() => () => stopRestTimer());

	/** Applies the difficulty palette to the whole app while this training is open. */
	$effect(() => {
		const root = document.documentElement;
		root.dataset.difficulty = training.difficulty;
		return () => {
			delete root.dataset.difficulty;
		};
	});
</script>

<svelte:head>
	<title>{training.title} · {planLabels[training.plan]} {training.option} — App de Treino</title>
</svelte:head>

<div class="page" data-difficulty={training.difficulty}>
	<div class="accent-bar" aria-hidden="true"></div>
	<header class="top-bar">
		<a class="back-btn" href={resolve('/')} aria-label="Voltar ao catálogo">
			<Icon name="arrow-left" size={20} />
		</a>
		<span class="top-title">Treino</span>
		<span class="top-spacer" aria-hidden="true"></span>
	</header>

	<div class="page-content">
		<section class="hero-card">
			<div class="hero-top">
				<div class="hero-icon {training.difficulty}">
					<Icon name="dumbbell" size={26} />
				</div>
				<div class="badges">
					<span class="category-badge">{planLabels[training.plan]}</span>
					<span class="difficulty-badge">{difficultyLabels[training.difficulty]}</span>
				</div>
			</div>

			<h1 class="hero-title">{training.title}</h1>

			<div class="stats">
				<div class="stat">
					<Icon name="grid" size={18} />
					<div>
						<p class="stat-label">Exercícios</p>
						<p class="stat-value">{training.exercises.length}</p>
					</div>
				</div>
				<div class="stat">
					<Icon name="layers" size={18} />
					<div>
						<p class="stat-label">Total de séries</p>
						<p class="stat-value">{totalSets}</p>
					</div>
				</div>
			</div>

			<div class="muscles">
				<p class="muscles-label">Grupos musculares</p>
				<div class="muscle-chips">
					{#each muscleGroups as group}
						<span class="muscle-chip">{group}</span>
					{/each}
				</div>
			</div>

			<button type="button" class="start-btn" onclick={startWorkout}>
				<Icon name="play" size={18} />
				{setsDone > 0 ? 'Reiniciar treino' : 'Iniciar treino'}
			</button>
		</section>

		<section class="exercises-section" id="exercises">
			<div class="section-head">
				<h2>Exercícios</h2>
				<span class="progress" title="Séries concluídas">{setsDone} / {totalSets}</span>
			</div>

			<div class="progress-card">
				<div class="progress-head">
					<span class="progress-title">Progresso do treino</span>
					<span class="progress-pct">{Math.round(progressPct)}%</span>
				</div>
				<div
					class="progress-track"
					role="progressbar"
					aria-label="Progresso do treino"
					aria-valuenow={Math.round(progressPct)}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuetext={`${setsDone} de ${totalSets} séries concluídas`}
				>
					<div class="progress-fill" style:width={`${progressPct}%`}></div>
				</div>
				<p class="progress-caption">{setsDone} de {totalSets} séries concluídas</p>
			</div>

			<div class="rest-card {restRunning ? 'running' : ''}">
				<div class="rest-head">
					<span class="rest-title">Descanso</span>
					{#if restRunning}
						<span class="rest-time" aria-live="off">{restLabel}</span>
					{:else}
						<span class="rest-hint">inicia ao concluir uma série</span>
					{/if}
				</div>
				{#if restRunning}
					<div
						class="rest-track"
						role="progressbar"
						aria-label="Tempo de descanso restante"
						aria-valuenow={restRemaining}
						aria-valuemin={0}
						aria-valuemax={restDuration}
					>
						<div class="rest-fill" style:width={`${restPct}%`}></div>
					</div>
				{/if}
				<div class="rest-options" role="group" aria-label="Duração do descanso">
					{#each restOptions as seconds}
						<button
							type="button"
							class="rest-chip {restDuration === seconds ? 'on' : ''}"
							aria-pressed={restDuration === seconds}
							onclick={() => {
								restDuration = seconds;
								if (restRunning) startRestTimer();
							}}>{seconds}s</button
						>
					{/each}
					{#if restRunning}
						<button type="button" class="rest-cancel" onclick={cancelRestTimer}>Cancelar</button>
					{/if}
				</div>
			</div>

			<ol class="exercise-list">
				{#each training.exercises as exercise, i (i)}
					{@const completed = doneSets[i]}
					{@const isDone = completed === exercise.sets}
					<li class="exercise-item {isDone ? 'done' : ''}">
						<div class="exercise-row">
							<div class="exercise-body">
								<span class="exercise-name">{exercise.muscle}</span>
								<div class="set-dots" aria-hidden="true">
									{#each Array.from({ length: exercise.sets }) as _, s}
										<span class="set-dot {s < completed ? 'on' : ''}"></span>
									{/each}
								</div>
							</div>
							<div class="stepper" role="group" aria-label={`Séries de ${exercise.muscle}`}>
								<button
									type="button"
									class="stepper-btn"
									aria-label={`Remover uma série concluída de ${exercise.muscle}`}
									disabled={completed === 0}
									onclick={() => removeSet(i)}
								>
									<Icon name="minus" size={16} strokeWidth={3} />
								</button>
								<span class="set-count" aria-label="{completed} de {exercise.sets} séries concluídas"
									>{completed}/{exercise.sets}</span
								>
								<button
									type="button"
									class="stepper-btn plus {isDone ? 'on' : ''}"
									aria-label={`Concluir uma série de ${exercise.muscle}`}
									disabled={isDone}
									onclick={() => addSet(i)}
								>
									<Icon name="plus" size={16} strokeWidth={3} />
								</button>
							</div>
						</div>
					</li>
				{/each}
			</ol>

			{#if allDone}
				<p class="complete-note">Treino completo — bom trabalho!</p>
			{/if}

			{#if setsDone > 0}
				<button class="reset-btn" onclick={resetChecklist}>Reiniciar checklist</button>
			{/if}
		</section>
	</div>
</div>

<style>
	.page {
		min-height: 100dvh;
	}

	/* Slim yellow accent bar, same as the home page */
	.accent-bar {
		height: 4px;
		background: var(--primary);
		flex-shrink: 0;
	}

	/* Top bar aligned with the content column */
	.top-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		max-width: var(--shell-max);
		margin: 0 auto;
		padding: 16px 16px 8px;
	}

	.back-btn {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow-soft);
	}

	.back-btn:hover {
		color: var(--primary-dark);
	}

	.back-btn:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.top-title {
		font-size: 14px;
		font-weight: 600;
		color: var(--muted);
	}

	.top-spacer {
		width: 40px;
	}

	.page-content {
		width: 100%;
		max-width: var(--shell-max);
		margin: 0 auto;
		padding: 8px 16px 60px;
	}

	/* Hero / summary card */
	.hero-card {
		background: var(--surface);
		border-radius: var(--radius-card);
		padding: 20px;
		box-shadow: var(--shadow-card);
	}

	.hero-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.hero-icon {
		width: 56px;
		height: 56px;
		border-radius: 16px;
		display: grid;
		place-items: center;
		line-height: 1;
		flex-shrink: 0;
	}

	.hero-icon.iniciante {
		background: var(--green-light);
		color: var(--green-dark);
	}

	.hero-icon.intermediario {
		background: var(--yellow-light);
		color: var(--yellow-dark);
	}

	.hero-icon.avancado {
		background: var(--red-light);
		color: var(--red-dark);
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 6px;
	}

	.category-badge {
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		padding: 4px 9px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.difficulty-badge {
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		padding: 4px 9px;
		border-radius: var(--radius-pill);
		background: var(--primary-dark);
		color: #fff;
	}

	.hero-title {
		margin: 14px 0 18px;
		font-size: 26px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: var(--text);
		line-height: 1.15;
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-bottom: 16px;
	}

	.stat {
		display: flex;
		align-items: center;
		gap: 10px;
		background: var(--bg);
		border-radius: 14px;
		padding: 12px;
	}

	.stat :global(svg) {
		color: var(--primary-dark);
		flex-shrink: 0;
	}

	.stat-label {
		margin: 0 0 2px;
		font-size: 11px;
		font-weight: 600;
		color: var(--muted);
	}

	.stat-value {
		margin: 0;
		font-size: 14px;
		font-weight: 700;
		color: var(--text);
	}

	.muscles-label {
		margin: 0 0 8px;
		font-size: 11px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}

	.muscle-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	.muscle-chip {
		font-size: 12px;
		font-weight: 600;
		padding: 5px 11px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.start-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		margin-top: 18px;
		padding: 14px 20px;
		border: none;
		border-radius: var(--radius-pill);
		background: var(--primary);
		color: #2b160f;
		font-size: 15px;
		font-weight: 700;
		cursor: pointer;
		box-shadow: var(--shadow-soft);
		transition: transform 0.15s ease, background 0.15s ease, color 0.15s ease;
	}

	.start-btn:hover {
		background: var(--primary-dark);
		color: #fff;
	}

	.start-btn:active {
		transform: scale(0.98);
	}

	.start-btn:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	/* Exercises checklist */
	.exercises-section {
		margin-top: 22px;
	}

	.section-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 12px;
	}

	.section-head h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 600;
		color: var(--text);
	}

	.progress {
		font-size: 12px;
		font-weight: 700;
		padding: 3px 10px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.progress-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 16px;
		box-shadow: var(--shadow-soft);
		padding: 16px;
		margin-bottom: 16px;
	}

	.progress-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 10px;
	}

	.progress-title {
		font-size: 15px;
		font-weight: 600;
		color: var(--text);
	}

	.progress-pct {
		font-size: 18px;
		font-weight: 700;
		color: var(--green-dark);
		font-variant-numeric: tabular-nums;
	}

	.progress-track {
		height: 10px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		border-radius: var(--radius-pill);
		background: var(--primary);
		transition: width 0.25s ease;
	}

	.progress-caption {
		margin: 8px 0 0;
		font-size: 12px;
		color: var(--muted);
	}

	/* Rest timer */
	.rest-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 16px;
		box-shadow: var(--shadow-soft);
		padding: 16px;
		margin-bottom: 16px;
	}

	.rest-card.running {
		border-color: var(--primary);
	}

	.rest-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 10px;
	}

	.rest-title {
		font-size: 15px;
		font-weight: 600;
		color: var(--text);
	}

	.rest-hint {
		font-size: 12px;
		color: var(--muted);
	}

	.rest-time {
		font-size: 22px;
		font-weight: 700;
		color: var(--primary-dark);
		font-variant-numeric: tabular-nums;
	}

	.rest-track {
		height: 10px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		overflow: hidden;
		margin-bottom: 12px;
	}

	.rest-fill {
		height: 100%;
		border-radius: var(--radius-pill);
		background: var(--primary);
		transition: width 1s linear;
	}

	.rest-options {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.rest-chip {
		appearance: none;
		cursor: pointer;
		padding: 8px 16px;
		border-radius: var(--radius-pill);
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--muted);
		font-size: 13px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		transition: all 0.15s ease;
	}

	.rest-chip:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.rest-chip.on {
		background: var(--primary);
		border-color: var(--primary);
		color: #2b160f;
	}

	.rest-cancel {
		appearance: none;
		cursor: pointer;
		margin-left: auto;
		padding: 8px 14px;
		border-radius: var(--radius-pill);
		border: 1px solid var(--border);
		background: transparent;
		color: var(--muted);
		font-size: 12px;
		font-weight: 600;
	}

	.rest-cancel:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	.exercise-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}

	/* Narrow cards: stack the stepper below the name so it stays tappable */
	@media (max-width: 600px) {
		.exercise-row {
			flex-wrap: wrap;
		}

		.stepper {
			margin-left: auto;
		}
	}

	.exercise-item {
		background: var(--surface);
		border: 1px solid transparent;
		border-radius: 16px;
		box-shadow: var(--shadow-soft);
		transition: background 0.2s ease, border-color 0.2s ease;
	}

	.exercise-item.done {
		background: linear-gradient(135deg, var(--surface) 0%, var(--green-light) 100%);
		border-color: color-mix(in srgb, var(--coral-3) 40%, #ffffff);
	}

	.exercise-row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
	}

	/* Stepper: '−' undoes a set, '+' marks one more set as done */
	.stepper {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-shrink: 0;
	}

	.stepper-btn {
		appearance: none;
		padding: 0;
		cursor: pointer;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		border: 2px solid var(--border);
		background: var(--surface);
		color: var(--primary-dark);
		display: grid;
		place-items: center;
		transition: all 0.15s ease;
	}

	.stepper-btn:active:not(:disabled) {
		transform: scale(0.9);
	}

	.stepper-btn:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.stepper-btn:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.stepper-btn.plus {
		border-color: var(--primary);
		background: var(--primary-light);
	}

	.stepper-btn.plus.on {
		background: var(--green);
		border-color: var(--green);
		color: #0f2e18;
		opacity: 1;
	}

	.exercise-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 7px;
	}

	.exercise-name {
		font-size: 15px;
		font-weight: 600;
		color: var(--text);
	}

	.exercise-item.done .exercise-name {
		text-decoration: line-through;
		color: var(--muted);
	}

	/* Read-only dots showing how many sets are done */
	.set-dots {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
	}

	.set-dot {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--primary-light);
		border: 1px solid var(--border);
		transition: background 0.15s ease, border-color 0.15s ease;
	}

	.set-dot.on {
		background: var(--green);
		border-color: var(--green);
	}

	.set-count {
		min-width: 34px;
		text-align: center;
		font-size: 13px;
		font-weight: 700;
		color: var(--text);
		white-space: nowrap;
	}

	.complete-note {
		margin: 16px 0 0;
		padding: 12px 14px;
		text-align: center;
		font-size: 13px;
		font-weight: 600;
		color: var(--green-dark);
		background: var(--green-light);
		border-radius: 14px;
	}

	.reset-btn {
		margin-top: 16px;
		background: transparent;
		border: 1px solid var(--border);
		color: var(--muted);
		border-radius: var(--radius-pill);
		padding: 8px 16px;
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
		transition: border-color 0.15s ease, color 0.15s ease;
	}

	.reset-btn:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	@media (min-width: 520px) {
		.page-content {
			padding: 12px 20px 60px;
		}

		.hero-title {
			font-size: 28px;
		}
	}

	/* Same shell width as the home page */
	@media (min-width: 960px) {
		.top-bar,
		.page-content {
			max-width: 920px;
		}
	}
</style>
