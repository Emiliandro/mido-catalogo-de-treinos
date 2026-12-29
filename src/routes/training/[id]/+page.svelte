<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Icon from '../../../components/Icon.svelte';
	import { difficultyLabels, planLabels } from '#lib/trainings';

	let { data }: PageProps = $props();

	const training = $derived(data.training);

	const hasShoulder = $derived(training.exercises.some((e) => e.muscle === 'Ombro'));
	let extraDifficulty = $state(false);
	let circuitRounds = $state<1 | 2 | 3>(1);
	const circuitChoices = [1, 2, 3] as const;
	/** Workout checklist: each circuit round appends a copy of all exercises. */
	const workoutExercises = $derived(
		Array.from({ length: circuitRounds }, (_, round) =>
			training.exercises.map((exercise, exerciseIndex) => ({
				...exercise,
				key: `${round}-${exerciseIndex}`,
				round: round + 1
			}))
		).flat()
	);
	const totalSets = $derived(workoutExercises.reduce((sum, e) => sum + e.sets, 0));
	const EXERCISE_LABEL_WITH_DIFFICULTY = 'Bíceps p. Ombro';
	const muscleLabel = (muscle: string) =>
		extraDifficulty && muscle === 'Ombro' ? EXERCISE_LABEL_WITH_DIFFICULTY : muscle;
	const muscleGroups = $derived([
		...new Set(training.exercises.map((e) => muscleLabel(e.muscle)))
	]);

	/** Completed sets per exercise copy — each '+' tap marks one more set as done. */
	let doneSets = $state<number[]>(data.training.exercises.map(() => 0));
	const setsDone = $derived(doneSets.reduce((sum, n) => sum + n, 0));
	const progressPct = $derived(totalSets ? (setsDone / totalSets) * 100 : 0);
	const allDone = $derived(totalSets > 0 && setsDone === totalSets);
	const nextExerciseIndex = $derived(
		allDone ? -1 : doneSets.findIndex((n, i) => n < (workoutExercises[i]?.sets ?? 0))
	);

	const restOptions = [10, 15, 30, 45, 60, 90, 120] as const;
	let restDuration = $state<number>(30);
	let restRemaining = $state(0);
	let restTimer: ReturnType<typeof setInterval> | undefined;
	let restPicker = $state<HTMLDivElement>();
	let restScrollFrame: number | undefined;
	const restRunning = $derived(restRemaining > 0);
	const restPct = $derived(restDuration ? (restRemaining / restDuration) * 100 : 0);
	const restLabel = $derived(
		`${Math.floor(restRemaining / 60)}:${String(restRemaining % 60).padStart(2, '0')}`
	);

	/** The floating rest timer is the default presentation whenever a rest is running. */
	const showFloatingTimer = $derived(restRunning);

	/** Horizontal position of an option's center in the picker's scrollable content. */
	function restOptionCenter(option: HTMLElement) {
		if (!restPicker) return 0;
		const optionRect = option.getBoundingClientRect();
		const pickerRect = restPicker.getBoundingClientRect();
		return optionRect.left - pickerRect.left + restPicker.scrollLeft + optionRect.width / 2;
	}

	function scrollRestTo(seconds: number, behavior: ScrollBehavior = 'smooth') {
		if (!restPicker) return;
		const index = restOptions.findIndex((option) => option === seconds);
		const option = restPicker.querySelectorAll<HTMLElement>('.rest-option')[index];
		if (!option) return;
		restPicker.scrollTo({
			left: restOptionCenter(option) - restPicker.clientWidth / 2,
			behavior
		});
	}

	function selectRestOption(seconds: number) {
		if (restDuration !== seconds) {
			restDuration = seconds;
			if (restRunning) startRestTimer();
		}
		scrollRestTo(seconds);
	}

	/** Picks whichever option is closest to the center as the user scrolls. */
	function syncRestFromScroll() {
		if (!restPicker) return;
		const center = restPicker.scrollLeft + restPicker.clientWidth / 2;
		let closestIndex = 0;
		let closestDistance = Infinity;
		restPicker.querySelectorAll<HTMLElement>('.rest-option').forEach((option, index) => {
			const distance = Math.abs(restOptionCenter(option) - center);
			if (distance < closestDistance) {
				closestDistance = distance;
				closestIndex = index;
			}
		});
		const seconds = restOptions[closestIndex];
		if (seconds !== undefined && seconds !== restDuration) {
			restDuration = seconds;
			if (restRunning) startRestTimer();
		}
	}

	function handleRestScroll() {
		if (restScrollFrame !== undefined) cancelAnimationFrame(restScrollFrame);
		restScrollFrame = requestAnimationFrame(() => {
			restScrollFrame = undefined;
			syncRestFromScroll();
		});
	}

	onMount(() => {
		scrollRestTo(restDuration, 'auto');
	});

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
		doneSets[exerciseIndex] = Math.min(workoutExercises[exerciseIndex].sets, before + 1);
		// A completed set automatically starts the rest timer (unless that was the last set overall)
		if (doneSets[exerciseIndex] > before && !allDone) startRestTimer();
	}

	function removeSet(exerciseIndex: number) {
		doneSets[exerciseIndex] = Math.max(0, doneSets[exerciseIndex] - 1);
	}

	/** Switches the circuit copies (1x = off, 2x, 3x), keeping completed sets per copy. */
	function selectCircuit(rounds: 1 | 2 | 3) {
		if (rounds === circuitRounds) return;
		const total = training.exercises.length * rounds;
		const nextDone = Array.from({ length: total }, (_, i) => doneSets[i] ?? 0);
		circuitRounds = rounds;
		doneSets = nextDone;
	}

	/** Jump straight to a set count when tapping a progress segment. */
	function setExerciseSets(exerciseIndex: number, count: number) {
		const before = doneSets[exerciseIndex];
		const max = workoutExercises[exerciseIndex].sets;
		const next = Math.max(0, Math.min(max, count));
		if (next === before) return;
		const totalBefore = setsDone;
		doneSets[exerciseIndex] = next;
		if (next > before && totalBefore - before + next < totalSets) startRestTimer();
	}

	/** Optional post-workout stretches picked by the user ("Adicional"). */
	const STRETCH_SETS = 5;
	const stretchOptions = [
		{ id: 'prancha', name: 'Prancha' },
		{ id: 'cobra', name: 'Cobra' },
		{ id: 'cat-cow', name: 'Gato-camelo' }
	] as const;
	let selectedStretches = $state<string[]>([]);
	let stretchDone = $state<Record<string, number>>({});

	/** Body parts already present in the workout that can be repeated as an extra. */
	const REPEAT_SETS = 5;
	const repeatOptions = $derived([...new Set(training.exercises.map((e) => e.muscle))]);
	let selectedRepeats = $state<string[]>([]);
	let repeatDone = $state<Record<string, number>>({});
	let dessertOpen = $state(false);
	let dessertModal = $state<HTMLDivElement>();

	const stretchesDone = $derived(
		selectedStretches.reduce((sum, id) => sum + (stretchDone[id] ?? 0), 0)
	);
	const allStretchesDone = $derived(
		selectedStretches.length > 0 &&
			stretchesDone === selectedStretches.length * STRETCH_SETS
	);
	const repeatsDone = $derived(
		selectedRepeats.reduce((sum, muscle) => sum + (repeatDone[muscle] ?? 0), 0)
	);
	const allRepeatsDone = $derived(
		selectedRepeats.length > 0 && repeatsDone === selectedRepeats.length * REPEAT_SETS
	);

	function openDessert() {
		dessertOpen = true;
	}

	function closeDessert() {
		dessertOpen = false;
	}

	function toggleStretch(id: string) {
		if (selectedStretches.includes(id)) {
			selectedStretches = selectedStretches.filter((item) => item !== id);
			const nextDone = { ...stretchDone };
			delete nextDone[id];
			stretchDone = nextDone;
		} else {
			selectedStretches = [...selectedStretches, id];
			stretchDone = { ...stretchDone, [id]: 0 };
		}
	}

	function addStretchSet(id: string) {
		const before = stretchDone[id] ?? 0;
		if (before >= STRETCH_SETS) return;
		stretchDone = { ...stretchDone, [id]: before + 1 };
		startRestTimer();
	}

	function removeStretchSet(id: string) {
		const before = stretchDone[id] ?? 0;
		if (before <= 0) return;
		stretchDone = { ...stretchDone, [id]: before - 1 };
	}

	function setStretchSets(id: string, count: number) {
		const before = stretchDone[id] ?? 0;
		const next = Math.max(0, Math.min(STRETCH_SETS, count));
		if (next === before) return;
		stretchDone = { ...stretchDone, [id]: next };
		if (next > before) startRestTimer();
	}

	function toggleRepeat(muscle: string) {
		if (selectedRepeats.includes(muscle)) {
			selectedRepeats = selectedRepeats.filter((item) => item !== muscle);
			const nextDone = { ...repeatDone };
			delete nextDone[muscle];
			repeatDone = nextDone;
		} else {
			selectedRepeats = [...selectedRepeats, muscle];
			repeatDone = { ...repeatDone, [muscle]: 0 };
		}
	}

	function addRepeatSet(muscle: string) {
		const before = repeatDone[muscle] ?? 0;
		if (before >= REPEAT_SETS) return;
		repeatDone = { ...repeatDone, [muscle]: before + 1 };
		startRestTimer();
	}

	function removeRepeatSet(muscle: string) {
		const before = repeatDone[muscle] ?? 0;
		if (before <= 0) return;
		repeatDone = { ...repeatDone, [muscle]: before - 1 };
	}

	function setRepeatSets(muscle: string, count: number) {
		const before = repeatDone[muscle] ?? 0;
		const next = Math.max(0, Math.min(REPEAT_SETS, count));
		if (next === before) return;
		repeatDone = { ...repeatDone, [muscle]: next };
		if (next > before) startRestTimer();
	}

	const workoutSummary = $derived(buildWorkoutText());

	function openPrint() {
		printOpen = true;
	}

	function closePrint() {
		printOpen = false;
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		if (dessertOpen) closeDessert();
		else if (printOpen) closePrint();
	}

	$effect(() => {
		if (!dessertOpen && !printOpen) return;
		if (dessertOpen) dessertModal?.focus();
		else printModal?.focus();
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	});

	let copyState = $state<'idle' | 'done' | 'error'>('idle');
	let copyFeedbackTimer: ReturnType<typeof setTimeout> | undefined;
	let printOpen = $state(false);
	let printModal = $state<HTMLDivElement>();

	/** Builds the plain-text summary of the sets and stretches completed today. */
	function buildWorkoutText() {
		const now = new Date();
		const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

		const exerciseLines = workoutExercises
			.map((exercise, i) => {
				const done = doneSets[i];
				return done > 0 ? `${done}x ${muscleLabel(exercise.muscle)} |` : null;
			})
			.filter((line): line is string => line !== null);

		const stretchLines = selectedStretches
			.map((id) => {
				const done = stretchDone[id] ?? 0;
				const stretch = stretchOptions.find((item) => item.id === id);
				return done > 0 && stretch ? `${done}x ${stretch.name}` : null;
			})
			.filter((line): line is string => line !== null);

		const repeatLines = selectedRepeats
			.map((muscle) => {
				const done = repeatDone[muscle] ?? 0;
				return done > 0 ? `${done}x ${muscleLabel(muscle)} (repetir)` : null;
			})
			.filter((line): line is string => line !== null);

		const bonusLines = [...stretchLines, ...repeatLines];

		let text = `${date}\n\nTreino:\n${exerciseLines.join('\n')}`;
		text += `\n\nBônus:`;
		if (bonusLines.length > 0) text += `\n${bonusLines.join('\n')}`;
		return text;
	}

	function fallbackCopy(text: string) {
		const textarea = document.createElement('textarea');
		textarea.value = text;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.opacity = '0';
		document.body.appendChild(textarea);
		textarea.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		textarea.remove();
		return ok;
	}

	async function copyWorkout() {
		const text = buildWorkoutText();
		let ok = false;
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				ok = true;
			}
		} catch {
			ok = false;
		}
		if (!ok) ok = fallbackCopy(text);

		copyState = ok ? 'done' : 'error';
		if (copyFeedbackTimer !== undefined) clearTimeout(copyFeedbackTimer);
		copyFeedbackTimer = setTimeout(() => {
			copyFeedbackTimer = undefined;
			copyState = 'idle';
		}, 2200);
	}

	function resetChecklist() {
		doneSets = training.exercises.map(() => 0);
		extraDifficulty = false;
		circuitRounds = 1;
		selectedStretches = [];
		stretchDone = {};
		selectedRepeats = [];
		repeatDone = {};
		dessertOpen = false;
		printOpen = false;
		copyState = 'idle';
		if (copyFeedbackTimer !== undefined) {
			clearTimeout(copyFeedbackTimer);
			copyFeedbackTimer = undefined;
		}
		cancelRestTimer();
	}

	function startWorkout() {
		resetChecklist();
		document.getElementById('exercises')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		document.querySelector<HTMLButtonElement>('.stepper-btn.plus')?.focus({ preventScroll: true });
	}

	$effect(
		() => () => {
			stopRestTimer();
			if (restScrollFrame !== undefined) cancelAnimationFrame(restScrollFrame);
			if (copyFeedbackTimer !== undefined) clearTimeout(copyFeedbackTimer);
		}
	);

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

<svelte:window onkeydown={handleWindowKeydown} />

<div class="page" data-difficulty={training.difficulty}>
	<div class="accent-bar" aria-hidden="true"></div>
	<header class="top-bar">
		<a class="back-btn" href={resolve('/')} aria-label="Voltar ao catálogo">
			<Icon name="arrow-left" size={20} />
		</a>
		<span class="top-title">{training.title}</span>
		<span class="top-spacer" aria-hidden="true"></span>
		<div class="top-progress-track" aria-hidden="true">
			<span class="top-progress-fill" style:width={`${progressPct}%`}></span>
		</div>
	</header>

	<div class="page-content {showFloatingTimer ? 'has-float' : ''}">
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
						<p class="stat-value">{workoutExercises.length}</p>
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

			{#if hasShoulder}
				<button
					type="button"
					class="difficulty-toggle {extraDifficulty ? 'on' : ''}"
					aria-pressed={extraDifficulty}
					onclick={() => (extraDifficulty = !extraDifficulty)}
				>
					<span class="difficulty-icon" aria-hidden="true">
						<Icon name={extraDifficulty ? 'check' : 'plus'} size={13} strokeWidth={3} />
					</span>
					<span class="difficulty-text">
						<span class="difficulty-title">
							{extraDifficulty ? 'Dificuldade adicionada' : 'Adicionar dificuldade'}
						</span>
						<span class="difficulty-sub">Troca Ombro por Bíceps p. Ombro</span>
					</span>
					<span class="difficulty-switch" aria-hidden="true">
						<span class="difficulty-knob"></span>
					</span>
				</button>
			{/if}

			<div class="circuit-card {circuitRounds > 1 ? 'on' : ''}">
				<div class="circuit-head">
					<span class="difficulty-icon" aria-hidden="true">
						<Icon name="layers" size={13} strokeWidth={3} />
					</span>
					<span class="difficulty-text">
						<span class="difficulty-title">Circuito</span>
						<span class="difficulty-sub">
							{circuitRounds > 1
								? `Treino repetido ${circuitRounds}x`
								: 'Refaça o treino 2x ou 3x'}
						</span>
					</span>
				</div>
				<div class="circuit-options" role="group" aria-label="Repetições do circuito">
					{#each circuitChoices as rounds}
						<button
							type="button"
							class="circuit-option {circuitRounds === rounds ? 'on' : ''}"
							aria-pressed={circuitRounds === rounds}
							onclick={() => selectCircuit(rounds)}
						>
							{rounds === 1 ? 'Off' : `${rounds}x`}
						</button>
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
					<div class="progress-info">
						<span class="progress-title">Progresso do treino</span>
						<p class="progress-caption">
							{setsDone} de {totalSets} séries concluídas{circuitRounds > 1
								? ` · Circuito ${circuitRounds}x`
								: ''}
						</p>
					</div>
					<span class="progress-pct">{Math.round(progressPct)}%</span>
				</div>
				<div
					class="progress-track"
					role="progressbar"
					aria-label="Progresso do treino"
					aria-valuenow={Math.round(progressPct)}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuetext={`${setsDone} de {totalSets} séries concluídas`}
				>
					<div class="progress-fill" style:width={`${progressPct}%`}></div>
				</div>
			</div>

			<div class="rest-card {restRunning ? 'running' : ''}">
				<div class="rest-head">
					<span class="rest-title">
						<Icon name="clock" size={15} />
						Descanso
					</span>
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
				<div class="rest-controls">
					<div class="rest-picker-wrap">
						<div
							class="rest-picker"
							role="group"
							aria-label="Duração do descanso — role para escolher"
							bind:this={restPicker}
							onscroll={handleRestScroll}
						>
							{#each restOptions as seconds}
								<button
									type="button"
									class="rest-option {restDuration === seconds ? 'on' : ''}"
									aria-pressed={restDuration === seconds}
									onclick={() => selectRestOption(seconds)}>{seconds}s</button
								>
							{/each}
						</div>
					</div>
					{#if restRunning}
						<button type="button" class="rest-cancel" onclick={cancelRestTimer}>Cancelar</button>
					{/if}
				</div>
			</div>

			<ol class="exercise-list">
				{#each workoutExercises as exercise, i (exercise.key)}
					{@const completed = doneSets[i]}
					{@const exerciseSets = exercise.sets}
					{@const isDone = completed === exerciseSets}
					<li
						class="exercise-item {isDone ? 'done' : ''} {i === nextExerciseIndex && !isDone
							? 'next'
							: ''}"
					>
						<div class="exercise-row">
							<div class="exercise-body">
								<div class="exercise-heading">
									<span class="exercise-index" aria-hidden="true"
										>{String(i + 1).padStart(2, '0')}</span
									>
									<span class="exercise-name">{muscleLabel(exercise.muscle)}</span>
									{#if circuitRounds > 1}
										<span class="circuit-stage-badge">
											Etapa {exercise.round} de {circuitRounds}
										</span>
									{/if}
									{#if isDone}
										<span class="done-badge">
											<Icon name="check" size={11} strokeWidth={3} /> Feito
										</span>
									{:else if i === nextExerciseIndex}
										<span class="next-badge">Agora</span>
									{/if}
								</div>
								<div class="set-progress" aria-label={`Séries de ${muscleLabel(exercise.muscle)}`}>
									{#each Array.from({ length: exerciseSets }) as _, s}
										<button
											type="button"
											class="set-segment {s < completed ? 'on' : ''}"
											aria-label={`Marcar ${s + 1} de ${exerciseSets} séries de ${muscleLabel(exercise.muscle)}`}
											aria-pressed={s < completed}
											onclick={() => setExerciseSets(i, s + 1)}
										></button>
									{/each}
								</div>
								<span class="exercise-meta">{completed} de {exerciseSets} séries</span>
							</div>
							<div class="stepper" role="group" aria-label={`Séries de ${muscleLabel(exercise.muscle)}`}>
								<button
									type="button"
									class="stepper-btn"
									aria-label={`Remover uma série concluída de ${muscleLabel(exercise.muscle)}`}
									disabled={completed === 0}
									onclick={() => removeSet(i)}
								>
									<Icon name="minus" size={16} strokeWidth={3} />
								</button>
								<span class="set-count" aria-label="{completed} de {exerciseSets} séries concluídas"
									>{completed}<small>/{exerciseSets}</small></span
								>
								<button
									type="button"
									class="stepper-btn plus {isDone ? 'on' : ''}"
									aria-label={isDone
										? `${muscleLabel(exercise.muscle)} completo`
										: `Concluir uma série de ${muscleLabel(exercise.muscle)}`}
									disabled={isDone}
									onclick={() => addSet(i)}
								>
									<Icon name={isDone ? 'check' : 'plus'} size={16} strokeWidth={3} />
								</button>
							</div>
						</div>
					</li>
				{/each}
			</ol>

			<section class="dessert-section" aria-labelledby="dessert-title">
				<div class="section-head">
					<h2 id="dessert-title" class="dessert-title">
						<span class="dessert-title-icon" aria-hidden="true">
							<Icon name="sparkles" size={14} />
						</span>
						Adicional
					</h2>
				</div>

				<div class="additional-group">
					<div class="additional-group-head">
						<h3 class="additional-subtitle">
							<span class="additional-subtitle-icon" aria-hidden="true">
								<Icon name="sparkles" size={12} />
							</span>
							Alongamentos
						</h3>
						{#if selectedStretches.length > 0}
							<span class="dessert-count">
								{stretchesDone} de {selectedStretches.length * STRETCH_SETS} séries
							</span>
						{/if}
					</div>
					<p class="dessert-sub">Alongamentos opcionais para fechar o treino com calma.</p>

					{#if selectedStretches.length > 0}
						<ol class="exercise-list stretch-list">
							{#each selectedStretches as id, i (id)}
								{@const stretch = stretchOptions.find((item) => item.id === id)}
								{#if stretch}
									{@const completed = stretchDone[id] ?? 0}
									{@const isDone = completed === STRETCH_SETS}
									<li class="exercise-item {isDone ? 'done' : ''}">
										<div class="exercise-row">
											<div class="exercise-body">
												<div class="exercise-heading">
													<span class="exercise-index" aria-hidden="true"
														>S{String(i + 1).padStart(2, '0')}</span
													>
													<span class="exercise-name">{stretch.name}</span>
													{#if isDone}
														<span class="done-badge">
															<Icon name="check" size={11} strokeWidth={3} /> Feito
														</span>
													{/if}
												</div>
												<div class="set-progress" aria-label={`Séries de ${stretch.name}`}>
													{#each Array.from({ length: STRETCH_SETS }) as _, s}
														<button
															type="button"
															class="set-segment {s < completed ? 'on' : ''}"
															aria-label={`Marcar ${s + 1} de ${STRETCH_SETS} séries de ${stretch.name}`}
															aria-pressed={s < completed}
															onclick={() => setStretchSets(id, s + 1)}
														></button>
													{/each}
												</div>
												<span class="exercise-meta">{completed} de {STRETCH_SETS} séries</span>
											</div>
											<div class="stepper" role="group" aria-label={`Séries de ${stretch.name}`}>
												<button
													type="button"
													class="stepper-btn"
													aria-label={`Remover uma série de ${stretch.name}`}
													disabled={completed === 0}
													onclick={() => removeStretchSet(id)}
												>
													<Icon name="minus" size={16} strokeWidth={3} />
												</button>
												<span
													class="set-count"
													aria-label="{completed} de {STRETCH_SETS} séries concluídas"
													>{completed}<small>/{STRETCH_SETS}</small></span
												>
												<button
													type="button"
													class="stepper-btn plus {isDone ? 'on' : ''}"
													aria-label={isDone
														? `${stretch.name} completo`
														: `Concluir uma série de ${stretch.name}`}
													disabled={isDone}
													onclick={() => addStretchSet(id)}
												>
													<Icon name={isDone ? 'check' : 'plus'} size={16} strokeWidth={3} />
												</button>
											</div>
										</div>
									</li>
								{/if}
							{/each}
						</ol>
						{#if allStretchesDone}
							<p class="complete-note">
								<Icon name="check" size={15} strokeWidth={3} />
								Alongamentos completos — bom alongamento!
							</p>
						{/if}
					{/if}
				</div>

				<div class="additional-group">
					<div class="additional-group-head">
						<h3 class="additional-subtitle">
							<span class="additional-subtitle-icon" aria-hidden="true">
								<Icon name="dumbbell" size={12} />
							</span>
							Repetir
						</h3>
						{#if selectedRepeats.length > 0}
							<span class="dessert-count">
								{repeatsDone} de {selectedRepeats.length * REPEAT_SETS} séries
							</span>
						{/if}
					</div>
					<p class="dessert-sub">Repita uma parte do corpo presente no treino.</p>

					{#if selectedRepeats.length > 0}
						<ol class="exercise-list stretch-list">
							{#each selectedRepeats as muscle, i (muscle)}
								{@const name = muscleLabel(muscle)}
								{@const completed = repeatDone[muscle] ?? 0}
								{@const isDone = completed === REPEAT_SETS}
								<li class="exercise-item {isDone ? 'done' : ''}">
									<div class="exercise-row">
										<div class="exercise-body">
											<div class="exercise-heading">
												<span class="exercise-index" aria-hidden="true"
													>R{String(i + 1).padStart(2, '0')}</span
												>
												<span class="exercise-name">{name}</span>
												{#if isDone}
													<span class="done-badge">
														<Icon name="check" size={11} strokeWidth={3} /> Feito
													</span>
												{/if}
											</div>
											<div class="set-progress" aria-label={`Séries de ${name}`}>
												{#each Array.from({ length: REPEAT_SETS }) as _, s}
													<button
														type="button"
														class="set-segment {s < completed ? 'on' : ''}"
														aria-label={`Marcar ${s + 1} de ${REPEAT_SETS} séries de ${name}`}
														aria-pressed={s < completed}
														onclick={() => setRepeatSets(muscle, s + 1)}
													></button>
												{/each}
											</div>
											<span class="exercise-meta">{completed} de {REPEAT_SETS} séries</span>
										</div>
										<div class="stepper" role="group" aria-label={`Séries de ${name}`}>
											<button
												type="button"
												class="stepper-btn"
												aria-label={`Remover uma série de ${name}`}
												disabled={completed === 0}
												onclick={() => removeRepeatSet(muscle)}
											>
												<Icon name="minus" size={16} strokeWidth={3} />
											</button>
											<span
												class="set-count"
												aria-label="{completed} de {REPEAT_SETS} séries concluídas"
												>{completed}<small>/{REPEAT_SETS}</small></span
											>
											<button
												type="button"
												class="stepper-btn plus {isDone ? 'on' : ''}"
												aria-label={isDone
													? `${name} completo`
													: `Concluir uma série de ${name}`}
												disabled={isDone}
												onclick={() => addRepeatSet(muscle)}
											>
												<Icon name={isDone ? 'check' : 'plus'} size={16} strokeWidth={3} />
											</button>
										</div>
									</div>
								</li>
							{/each}
						</ol>
						{#if allRepeatsDone}
							<p class="complete-note">
								<Icon name="check" size={15} strokeWidth={3} />
								Repetir completo — boa repetição!
							</p>
						{/if}
					{/if}
				</div>

				<button type="button" class="dessert-open" onclick={openDessert}>
					<Icon name="sparkles" size={16} />
					Escolher adicionais
				</button>
			</section>

			{#if allDone}
				<p class="complete-note">
					<Icon name="check" size={15} strokeWidth={3} />
					Treino completo — bom trabalho!
				</p>
			{/if}

			{#if setsDone > 0 || selectedStretches.length > 0 || selectedRepeats.length > 0}
				<div class="checklist-actions">
					<button type="button" class="print-btn" onclick={openPrint}>
						<Icon name="printer" size={14} strokeWidth={2.5} />
						Print
					</button>
					<button
						type="button"
						class="copy-btn {copyState === 'done' ? 'done' : ''}"
						onclick={copyWorkout}
					>
						<Icon name={copyState === 'done' ? 'check' : 'copy'} size={14} strokeWidth={2.5} />
						{copyState === 'done'
							? 'Copiado!'
							: copyState === 'error'
								? 'Não foi possível copiar'
								: 'Copiar treino'}
					</button>
					<button type="button" class="reset-btn" onclick={resetChecklist}>
						Reiniciar checklist
					</button>
				</div>
			{/if}
		</section>
	</div>

	{#if showFloatingTimer}
		<div class="rest-float" role="status" aria-live="off">
			<div class="rest-float-head">
				<span class="rest-float-label">
					<Icon name="clock" size={16} />
					Descanso
				</span>
				<span class="rest-float-time">{restLabel}</span>
				<button type="button" class="rest-cancel" onclick={cancelRestTimer}>Cancelar</button>
			</div>
			<div
				class="rest-float-track"
				role="progressbar"
				aria-label="Tempo de descanso restante"
				aria-valuenow={restRemaining}
				aria-valuemin={0}
				aria-valuemax={restDuration}
			>
				<div class="rest-float-fill" style:width={`${restPct}%`}></div>
			</div>
		</div>
	{/if}

	{#if dessertOpen}
		<div class="modal-layer">
			<button
				type="button"
				class="modal-backdrop"
				aria-label="Fechar adicional"
				onclick={closeDessert}
			></button>
			<div
				class="modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="dessert-modal-title"
				tabindex="-1"
				bind:this={dessertModal}
			>
				<div class="modal-head">
					<div>
						<h2 id="dessert-modal-title">Adicional</h2>
						<p class="modal-sub">
							Opcional: escolha alongamentos e partes do corpo para repetir. Cada um leva {STRETCH_SETS} séries.
						</p>
					</div>
					<button type="button" class="modal-close" aria-label="Fechar" onclick={closeDessert}>
						<Icon name="x" size={18} strokeWidth={2.5} />
					</button>
				</div>
				<h3 class="modal-section-title">Alongamentos</h3>
				<div class="dessert-options">
					{#each stretchOptions as stretch (stretch.id)}
						{@const active = selectedStretches.includes(stretch.id)}
						<button
							type="button"
							class="dessert-option {active ? 'active' : ''}"
							aria-pressed={active}
							onclick={() => toggleStretch(stretch.id)}
						>
							<span class="dessert-option-icon">
								<Icon name={active ? 'check' : 'plus'} size={14} strokeWidth={3} />
							</span>
							<span class="dessert-option-name">{stretch.name}</span>
							<span class="dessert-option-state">{active ? 'Selecionado' : 'Selecionar'}</span>
						</button>
					{/each}
				</div>
				<h3 class="modal-section-title">Repetir</h3>
				<p class="modal-section-hint">Adicione uma parte do corpo presente no treino.</p>
				<div class="dessert-options">
					{#each repeatOptions as muscle (muscle)}
						{@const active = selectedRepeats.includes(muscle)}
						<button
							type="button"
							class="dessert-option {active ? 'active' : ''}"
							aria-pressed={active}
							onclick={() => toggleRepeat(muscle)}
						>
							<span class="dessert-option-icon">
								<Icon name={active ? 'check' : 'plus'} size={14} strokeWidth={3} />
							</span>
							<span class="dessert-option-name">{muscleLabel(muscle)}</span>
							<span class="dessert-option-state">{active ? 'Selecionado' : 'Selecionar'}</span>
						</button>
					{/each}
				</div>
				<button type="button" class="modal-done" onclick={closeDessert}>Pronto</button>
			</div>
		</div>
	{/if}

	{#if printOpen}
		<div class="modal-layer">
			<button
				type="button"
				class="modal-backdrop"
				aria-label="Fechar resumo do treino"
				onclick={closePrint}
			></button>
			<div
				class="modal print-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="print-modal-title"
				tabindex="-1"
				bind:this={printModal}
			>
				<div class="modal-head">
					<div>
						<h2 id="print-modal-title">Treino feito</h2>
						<p class="modal-sub">Resumo do que você concluiu hoje.</p>
					</div>
					<button type="button" class="modal-close" aria-label="Fechar" onclick={closePrint}>
						<Icon name="x" size={18} strokeWidth={2.5} />
					</button>
				</div>
				<pre class="workout-print">{workoutSummary}</pre>
				<button type="button" class="modal-done" onclick={closePrint}>Fechar</button>
			</div>
		</div>
	{/if}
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

	/* Sticky translucent top bar with live workout progress */
	.top-bar {
		position: sticky;
		top: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		max-width: var(--shell-max);
		margin: 0 auto;
		padding: calc(12px + env(safe-area-inset-top, 0px)) 16px 12px;
	}

	.top-bar::before {
		content: '';
		position: absolute;
		inset: 0;
		left: 50%;
		width: 100vw;
		transform: translateX(-50%);
		z-index: -1;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		border-bottom: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
	}

	.back-btn {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		flex-shrink: 0;
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow-soft);
		transition:
			color 0.15s ease,
			transform 0.15s ease;
	}

	.back-btn:active {
		transform: scale(0.94);
	}

	.back-btn:hover {
		color: var(--primary-dark);
	}

	.back-btn:focus-visible {
		outline: 2px solid var(--primary);
		outline-offset: 2px;
	}

	.top-title {
		flex: 1;
		min-width: 0;
		text-align: center;
		font-size: 15px;
		font-weight: 700;
		color: var(--text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.top-spacer {
		width: 40px;
		flex-shrink: 0;
	}

	.top-progress-track {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 3px;
		background: color-mix(in srgb, var(--primary) 18%, transparent);
		overflow: hidden;
	}

	.top-progress-fill {
		display: block;
		height: 100%;
		border-radius: 0 var(--radius-pill) var(--radius-pill) 0;
		background: var(--primary);
		transition: width 0.3s ease;
	}

	.page-content {
		width: 100%;
		max-width: var(--shell-max);
		margin: 0 auto;
		padding: 8px 16px 60px;
	}

	/* Hero / summary card */
	.hero-card {
		position: relative;
		overflow: hidden;
		background: linear-gradient(
			165deg,
			var(--surface) 0%,
			color-mix(in srgb, var(--surface) 82%, var(--primary-light)) 100%
		);
		border: 1px solid color-mix(in srgb, var(--border) 75%, transparent);
		border-radius: var(--radius-card);
		padding: 18px;
		box-shadow: var(--shadow-card);
	}

	.hero-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.hero-icon {
		width: 52px;
		height: 52px;
		border-radius: 16px;
		display: grid;
		place-items: center;
		line-height: 1;
		flex-shrink: 0;
		box-shadow: inset 0 0 0 1px rgba(24, 24, 27, 0.04);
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
		margin: 12px 0 16px;
		font-size: 25px;
		font-weight: 700;
		letter-spacing: -0.02em;
		color: var(--text);
		line-height: 1.12;
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin-bottom: 14px;
	}

	.stat {
		display: flex;
		align-items: center;
		gap: 10px;
		background: color-mix(in srgb, var(--surface) 72%, var(--bg));
		border: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
		border-radius: 13px;
		padding: 10px 12px;
	}

	.stat :global(svg) {
		color: var(--primary-dark);
		flex-shrink: 0;
	}

	.stat-label {
		margin: 0 0 1px;
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
	}

	.stat-value {
		margin: 0;
		font-size: 16px;
		font-weight: 800;
		line-height: 1.1;
		color: var(--text);
		font-variant-numeric: tabular-nums;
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

	.difficulty-toggle {
		appearance: none;
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		margin-top: 14px;
		padding: 10px 12px;
		text-align: left;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: color-mix(in srgb, var(--surface) 72%, var(--bg));
		color: var(--text);
		cursor: pointer;
		transition:
			background 0.18s ease,
			border-color 0.18s ease,
			box-shadow 0.18s ease;
	}

	.difficulty-toggle:hover {
		border-color: var(--primary);
	}

	.difficulty-toggle.on {
		border-color: color-mix(in srgb, var(--primary) 55%, var(--border));
		background: linear-gradient(
			135deg,
			var(--surface) 0%,
			color-mix(in srgb, var(--primary-light) 65%, var(--surface)) 100%
		);
		box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 14%, transparent);
	}

	.difficulty-toggle:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.difficulty-icon {
		width: 26px;
		height: 26px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--primary-light);
		color: var(--primary-dark);
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	.difficulty-toggle.on .difficulty-icon {
		background: var(--primary);
		color: #2b160f;
	}

	.difficulty-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.difficulty-title {
		font-size: 12.5px;
		font-weight: 700;
		line-height: 1.25;
		color: var(--text);
	}

	.difficulty-sub {
		font-size: 11px;
		line-height: 1.3;
		color: var(--muted);
	}

	.difficulty-switch {
		position: relative;
		width: 38px;
		height: 22px;
		flex-shrink: 0;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--muted) 22%, var(--surface));
		box-shadow: inset 0 0 0 1px var(--border);
		transition: background 0.18s ease;
	}

	.difficulty-knob {
		position: absolute;
		top: 3px;
		left: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
		transition: transform 0.18s ease;
	}

	.difficulty-toggle.on .difficulty-switch {
		background: var(--primary);
		box-shadow: inset 0 0 0 1px var(--primary);
	}

	.difficulty-toggle.on .difficulty-knob {
		transform: translateX(16px);
	}

	.circuit-card {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 10px;
		padding: 10px 12px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: color-mix(in srgb, var(--surface) 72%, var(--bg));
		transition:
			background 0.18s ease,
			border-color 0.18s ease,
			box-shadow 0.18s ease;
	}

	.difficulty-toggle + .circuit-card {
		margin-top: 10px;
	}

	.circuit-card.on {
		border-color: color-mix(in srgb, var(--primary) 55%, var(--border));
		background: linear-gradient(
			135deg,
			var(--surface) 0%,
			color-mix(in srgb, var(--primary-light) 65%, var(--surface)) 100%
		);
		box-shadow: 0 4px 14px color-mix(in srgb, var(--primary) 14%, transparent);
	}

	.circuit-head {
		display: flex;
		align-items: center;
		gap: 10px;
		flex: 1;
		min-width: 0;
	}

	.circuit-card.on .difficulty-icon {
		background: var(--primary);
		color: #2b160f;
	}

	.circuit-options {
		display: inline-flex;
		gap: 4px;
		padding: 3px;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--surface) 80%, var(--bg));
		border: 1px solid var(--border);
	}

	.circuit-option {
		appearance: none;
		min-width: 42px;
		padding: 7px 12px;
		border: none;
		border-radius: var(--radius-pill);
		background: transparent;
		color: var(--muted);
		font-size: 12px;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.circuit-option:hover {
		color: var(--primary-dark);
	}

	.circuit-option.on {
		background: var(--primary);
		color: #2b160f;
	}

	.circuit-option:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.start-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		min-height: 48px;
		margin-top: 12px;
		padding: 13px 20px;
		border: none;
		border-radius: var(--radius-pill);
		background: var(--primary);
		color: #2b160f;
		font-size: 15px;
		font-weight: 700;
		cursor: pointer;
		box-shadow: 0 6px 18px color-mix(in srgb, var(--primary) 32%, transparent);
		transition:
			transform 0.15s ease,
			background 0.15s ease,
			color 0.15s ease;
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
		scroll-margin-top: 72px;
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
		padding: 14px 16px;
		margin-bottom: 14px;
	}

	.progress-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 10px;
	}

	.progress-info {
		min-width: 0;
	}

	.progress-title {
		display: block;
		font-size: 14px;
		font-weight: 600;
		color: var(--text);
	}

	.progress-pct {
		flex-shrink: 0;
		font-size: 17px;
		font-weight: 800;
		line-height: 1;
		padding: 6px 10px;
		border-radius: var(--radius-pill);
		background: var(--green-light);
		color: var(--green-dark);
		font-variant-numeric: tabular-nums;
	}

	.progress-track {
		height: 8px;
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
		margin: 2px 0 0;
		font-size: 11.5px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}

	/* Rest timer */
	.rest-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 16px;
		box-shadow: var(--shadow-soft);
		padding: 14px 16px;
		margin-bottom: 14px;
		transition:
			border-color 0.2s ease,
			background 0.2s ease,
			box-shadow 0.2s ease;
	}

	.rest-card.running {
		border-color: var(--primary);
		background: linear-gradient(
			135deg,
			var(--surface) 0%,
			color-mix(in srgb, var(--primary-light) 55%, var(--surface)) 100%
		);
		box-shadow: 0 6px 20px color-mix(in srgb, var(--primary) 16%, transparent);
	}

	.rest-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 10px;
	}

	.rest-title {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		font-weight: 700;
		color: var(--text);
	}

	.rest-title :global(svg) {
		color: var(--primary-dark);
		flex-shrink: 0;
	}

	.rest-hint {
		font-size: 11.5px;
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

	/* Floating rest timer shown while a rest is running */
	.page-content.has-float {
		padding-bottom: 132px;
	}

	.rest-float {
		position: fixed;
		left: 50%;
		bottom: calc(12px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		z-index: 50;
		width: min(calc(100% - 24px), 440px);
		padding: 10px 14px 12px;
		background: var(--surface);
		border: 1px solid var(--primary);
		border-radius: 18px;
		box-shadow: var(--shadow-card);
		animation: rest-float-in 0.2s ease;
	}

	@keyframes rest-float-in {
		from {
			opacity: 0;
			transform: translate(-50%, 12px);
		}
		to {
			opacity: 1;
			transform: translate(-50%, 0);
		}
	}

	.rest-float-head {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 8px;
	}

	.rest-float-label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 13px;
		font-weight: 600;
		color: var(--text);
	}

	.rest-float-label :global(svg) {
		color: var(--primary-dark);
		flex-shrink: 0;
	}

	.rest-float-time {
		margin-left: auto;
		font-size: 24px;
		font-weight: 700;
		line-height: 1;
		color: var(--primary-dark);
		font-variant-numeric: tabular-nums;
	}

	.rest-float-track {
		height: 8px;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		overflow: hidden;
	}

	.rest-float-fill {
		height: 100%;
		border-radius: var(--radius-pill);
		background: var(--primary);
		transition: width 1s linear;
	}

	/* Horizontal scroll picker for the rest duration */
	.rest-controls {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.rest-picker-wrap {
		position: relative;
		flex: 1;
		min-width: 0;
		overflow: hidden;
	}

	.rest-picker-wrap::before,
	.rest-picker-wrap::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		width: 28px;
		pointer-events: none;
		z-index: 1;
	}

	.rest-picker-wrap::before {
		left: 0;
		background: linear-gradient(90deg, var(--surface), transparent);
	}

	.rest-picker-wrap::after {
		right: 0;
		background: linear-gradient(270deg, var(--surface), transparent);
	}

	.rest-picker {
		display: flex;
		align-items: center;
		gap: 8px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
		padding: 4px calc(50% - 36px);
	}

	.rest-picker::-webkit-scrollbar {
		display: none;
	}

	.rest-option {
		appearance: none;
		cursor: pointer;
		flex: 0 0 72px;
		height: 44px;
		padding: 0;
		border: none;
		border-radius: 12px;
		background: transparent;
		color: var(--muted);
		font-size: 15px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		scroll-snap-align: center;
		scroll-snap-stop: always;
		transition:
			background 0.15s ease,
			color 0.15s ease,
			transform 0.15s ease;
	}

	.rest-option.on {
		background: var(--primary);
		color: #2b160f;
		box-shadow: var(--shadow-soft);
	}

	.rest-option:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.rest-cancel {
		appearance: none;
		cursor: pointer;
		flex-shrink: 0;
		min-height: 36px;
		padding: 8px 12px;
		border-radius: var(--radius-pill);
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		font-size: 12px;
		font-weight: 600;
		transition:
			border-color 0.15s ease,
			color 0.15s ease;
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
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
	}

	.exercise-item {
		position: relative;
		overflow: hidden;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 16px;
		box-shadow: var(--shadow-soft);
		transition:
			background 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}

	/* Colored left accent rail */
	.exercise-item::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 4px;
		background: var(--primary);
		opacity: 0.55;
		transition:
			background 0.2s ease,
			opacity 0.2s ease;
	}

	.exercise-item:hover {
		box-shadow: var(--shadow-card);
	}

	.exercise-item.next {
		border-color: color-mix(in srgb, var(--primary) 48%, var(--border));
		box-shadow: 0 4px 16px color-mix(in srgb, var(--primary) 14%, transparent);
	}

	.exercise-item.next::before {
		opacity: 1;
	}

	.exercise-item.done {
		background: linear-gradient(135deg, var(--surface) 0%, var(--green-light) 100%);
		border-color: color-mix(in srgb, var(--coral-3) 40%, #ffffff);
	}

	.exercise-item.done::before {
		background: var(--green);
		opacity: 1;
	}

	.exercise-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 14px 14px 14px 18px;
	}

	.exercise-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.exercise-heading {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 7px;
		min-width: 0;
	}

	.exercise-index {
		padding: 2px 5px;
		border-radius: 6px;
		background: var(--primary-light);
		color: var(--primary-dark);
		font-size: 10px;
		font-weight: 800;
		line-height: 1.2;
		letter-spacing: 0.04em;
	}

	.exercise-item.done .exercise-index {
		background: color-mix(in srgb, var(--coral-3) 24%, #ffffff);
		color: var(--green-dark);
	}

	.exercise-name {
		font-size: 15px;
		font-weight: 700;
		color: var(--text);
		letter-spacing: -0.01em;
	}

	.exercise-item.done .exercise-name {
		color: var(--muted);
	}

	.done-badge,
	.next-badge,
	.circuit-stage-badge {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 2px 6px;
		border-radius: var(--radius-pill);
		font-size: 9px;
		font-weight: 800;
		line-height: 1.3;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.done-badge {
		background: color-mix(in srgb, var(--coral-3) 25%, #ffffff);
		color: var(--green-dark);
	}

	.next-badge {
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.circuit-stage-badge {
		background: var(--blue-light);
		color: var(--blue-dark);
	}

	/* Interactive segmented progress: tap a segment to jump to that set */
	.set-progress {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.set-segment {
		appearance: none;
		flex: 1 1 0;
		min-width: 8px;
		max-width: 34px;
		height: 10px;
		padding: 0;
		border: none;
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		box-shadow: inset 0 0 0 1px var(--border);
		cursor: pointer;
		transition:
			background 0.18s ease,
			transform 0.15s ease,
			box-shadow 0.18s ease;
	}

	.set-segment:hover {
		transform: scaleY(1.25);
	}

	.set-segment.on {
		background: var(--green);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--coral-3) 60%, #0d1f13);
	}

	.set-segment:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.exercise-meta {
		font-size: 11px;
		font-weight: 600;
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* Stepper: '−' undoes a set, '+' marks one more set as done */
	.stepper {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}

	.stepper-btn {
		appearance: none;
		padding: 0;
		cursor: pointer;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--primary-dark);
		display: grid;
		place-items: center;
		transition: all 0.15s ease;
	}

	.stepper-btn:hover:not(:disabled) {
		background: var(--primary-light);
		border-color: var(--primary);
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
		background: var(--primary);
		color: #2b160f;
		box-shadow: 0 4px 12px color-mix(in srgb, var(--coral-1) 28%, transparent);
	}

	.stepper-btn.plus:hover:not(:disabled) {
		border-color: var(--primary-dark);
		background: var(--primary-dark);
		color: #fff;
	}

	.stepper-btn.plus.on,
	.stepper-btn.plus.on:hover:not(:disabled) {
		border-color: var(--green);
		background: var(--green);
		color: #0f2e18;
		box-shadow: none;
		opacity: 1;
	}

	.set-count {
		min-width: 34px;
		text-align: center;
		font-size: 14px;
		font-weight: 800;
		color: var(--text);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.set-count small {
		font-size: 11px;
		font-weight: 700;
		color: var(--muted);
	}

	/* Adicional: optional stretches chosen by the user */
	.dessert-section {
		margin-top: 22px;
		padding: 16px;
		background: linear-gradient(
			180deg,
			var(--surface) 0%,
			color-mix(in srgb, var(--primary-light) 28%, var(--surface)) 100%
		);
		border: 1px solid var(--border);
		border-radius: var(--radius-card);
		box-shadow: var(--shadow-soft);
		scroll-margin-top: 12px;
	}

	.dessert-title {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}

	.dessert-title-icon {
		width: 28px;
		height: 28px;
		display: grid;
		place-items: center;
		border-radius: 10px;
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.dessert-count {
		font-size: 11px;
		font-weight: 700;
		padding: 4px 9px;
		border-radius: var(--radius-pill);
		background: var(--green-light);
		color: var(--green-dark);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.dessert-sub {
		margin: -4px 0 12px;
		font-size: 12px;
		line-height: 1.4;
		color: var(--muted);
	}

	.additional-group {
		padding-top: 12px;
		margin-top: 12px;
		border-top: 1px solid var(--border);
	}

	.additional-group:first-of-type {
		padding-top: 0;
		margin-top: 0;
		border-top: none;
	}

	.additional-group-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 8px;
	}

	.additional-subtitle {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 14px;
		font-weight: 700;
		color: var(--text);
	}

	.additional-subtitle-icon {
		width: 24px;
		height: 24px;
		display: grid;
		place-items: center;
		border-radius: 8px;
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.additional-group .dessert-sub {
		margin: 0 0 10px;
	}

	.dessert-open {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		margin-top: 12px;
		padding: 13px 18px;
		border: 1px dashed var(--primary);
		border-radius: var(--radius-pill);
		background: var(--primary-light);
		color: var(--primary-dark);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease,
			border-color 0.15s ease;
	}

	.dessert-open:hover {
		background: var(--primary);
		border-style: solid;
		color: #2b160f;
	}

	.dessert-open:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	/* Adicional popup */
	.modal-layer {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.modal-backdrop {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: none;
		background: rgba(18, 18, 20, 0.48);
		cursor: pointer;
	}

	.modal {
		position: relative;
		z-index: 1;
		width: min(100%, 440px);
		max-height: 88dvh;
		overflow-y: auto;
		padding: 20px 18px calc(18px + env(safe-area-inset-bottom, 0px));
		border-radius: 22px 22px 0 0;
		background: var(--surface);
		box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.18);
		animation: modal-up 0.22s ease;
		outline: none;
	}

	@keyframes modal-up {
		from {
			opacity: 0;
			transform: translateY(24px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}

	.modal-head h2 {
		margin: 0 0 4px;
		font-size: 20px;
		font-weight: 600;
		color: var(--text);
		letter-spacing: -0.01em;
	}

	.modal-sub {
		margin: 0;
		font-size: 12px;
		line-height: 1.35;
		color: var(--muted);
	}

	.modal-section-title {
		margin: 0 0 10px;
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.01em;
		color: var(--text);
	}

	.modal-section-title:not(:first-of-type) {
		padding-top: 14px;
		margin-top: 2px;
		border-top: 1px solid var(--border);
	}

	.modal-section-hint {
		margin: -6px 0 10px;
		font-size: 12px;
		line-height: 1.35;
		color: var(--muted);
	}

	.modal-close {
		appearance: none;
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: var(--bg);
		color: var(--muted);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.modal-close:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	.modal-close:focus-visible,
	.dessert-option:focus-visible,
	.modal-done:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.dessert-options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin-bottom: 16px;
	}

	.dessert-option {
		appearance: none;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 12px;
		text-align: left;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
		color: var(--text);
		cursor: pointer;
		transition:
			background 0.18s ease,
			border-color 0.18s ease,
			transform 0.15s ease;
	}

	.dessert-option:hover {
		transform: translateY(-1px);
		border-color: var(--primary);
	}

	.dessert-option.active {
		background: linear-gradient(135deg, var(--surface) 0%, var(--green-light) 100%);
		border-color: color-mix(in srgb, var(--coral-3) 45%, #ffffff);
	}

	.dessert-option-icon {
		width: 28px;
		height: 28px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--primary-light);
		color: var(--primary-dark);
		transition:
			background 0.18s ease,
			color 0.18s ease;
	}

	.dessert-option.active .dessert-option-icon {
		background: var(--green);
		color: #0f2e18;
	}

	.dessert-option-name {
		font-size: 13px;
		font-weight: 700;
		line-height: 1.2;
	}

	.dessert-option-state {
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
	}

	.dessert-option.active .dessert-option-state {
		color: var(--green-dark);
	}

	.modal-done {
		appearance: none;
		width: 100%;
		padding: 14px 20px;
		border: none;
		border-radius: var(--radius-pill);
		background: var(--primary);
		color: #2b160f;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease;
	}

	.modal-done:hover {
		background: var(--primary-dark);
		color: #fff;
	}

	/* Two columns only when the content shell is wide enough (same 960px breakpoint as the layout) */
	@media (min-width: 960px) {
		.exercise-list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.complete-note {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin: 16px 0 0;
		padding: 13px 14px;
		text-align: center;
		font-size: 13px;
		font-weight: 700;
		color: var(--green-dark);
		background: var(--green-light);
		border: 1px solid color-mix(in srgb, var(--coral-3) 35%, transparent);
		border-radius: 14px;
	}

	.complete-note :global(svg) {
		flex-shrink: 0;
	}

	.checklist-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 10px;
		margin-top: 16px;
	}

	.copy-btn,
	.print-btn,
	.reset-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-height: 40px;
		border-radius: var(--radius-pill);
		padding: 10px 15px;
		font-size: 12px;
		font-weight: 700;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			color 0.15s ease,
			background 0.15s ease;
	}

	.copy-btn {
		border: 1px solid var(--primary);
		background: var(--primary-light);
		color: var(--primary-dark);
	}

	.copy-btn:hover {
		background: var(--primary);
		color: #2b160f;
	}

	.copy-btn.done {
		border-color: var(--green);
		background: var(--green-light);
		color: var(--green-dark);
	}

	.print-btn {
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text);
	}

	.print-btn:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	.copy-btn:focus-visible,
	.print-btn:focus-visible,
	.reset-btn:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.workout-print {
		margin: 0 0 16px;
		padding: 14px;
		max-height: 50dvh;
		overflow: auto;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 14px;
		color: var(--text);
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 12.5px;
		line-height: 1.65;
		white-space: pre-wrap;
		word-break: break-word;
	}

	.reset-btn {
		margin: 0;
		background: transparent;
		border: 1px solid var(--border);
		color: var(--muted);
		font-weight: 600;
	}

	.reset-btn:hover {
		border-color: var(--primary);
		color: var(--primary-dark);
	}

	.reset-btn:focus-visible {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	@media (min-width: 520px) {
		.page-content {
			padding: 12px 20px 60px;
		}

		.hero-title {
			font-size: 28px;
		}

		.modal-layer {
			align-items: center;
			padding: 20px;
		}

		.modal {
			border-radius: 22px;
			padding: 22px;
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
