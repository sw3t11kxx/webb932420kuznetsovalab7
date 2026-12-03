'use strict';

/*
 * ЛР №7. REST-маршруты /api/workouts (вариант 18 — «Тренировки и упражнения»).
 *
 *   GET    /api/workouts        список (+ ?type=cardio, ?order=desc), суммарная длительность
 *   GET    /api/workouts/:id    одна тренировка
 *   POST   /api/workouts        создать
 *   PUT    /api/workouts/:id    обновить (можно передать часть полей)
 *   DELETE /api/workouts/:id    удалить
 */

const express = require('express');
const repo = require('../workoutsRepo');

const router = express.Router();

// id должен быть положительным целым числом, иначе считаем, что записи нет
function parseId(raw) {
	return /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
}

// Проверка полей. Возвращает { error } или { value }.
// current — уже существующая запись (для PUT: недостающие поля берутся из неё)
function validate(body, current) {
	const data = body && typeof body === 'object' ? body : {};
	const value = {
		workout_name: current ? current.workout_name : undefined,
		duration_min: current ? current.duration_min : undefined,
		type: current ? current.type : undefined
	};

	if (data.workout_name !== undefined) {
		if (typeof data.workout_name !== 'string' || data.workout_name.trim() === '') {
			return { error: 'Invalid workout_name: must be a non-empty string' };
		}
		if (data.workout_name.trim().length > 100) {
			return { error: 'Invalid workout_name: too long (max 100 characters)' };
		}
		value.workout_name = data.workout_name.trim();
	}

	if (data.duration_min !== undefined) {
		const number = typeof data.duration_min === 'string' && data.duration_min.trim() !== ''
			? Number(data.duration_min)
			: data.duration_min;
		if (typeof number !== 'number' || !Number.isInteger(number) || number <= 0) {
			return { error: 'Invalid duration_min: must be an integer greater than 0' };
		}
		value.duration_min = number;
	}

	if (data.type !== undefined) {
		if (typeof data.type !== 'string' || !repo.TYPES.includes(data.type)) {
			return { error: 'Invalid type: must be one of ' + repo.TYPES.join(', ') };
		}
		value.type = data.type;
	}

	// Все три поля обязательны (при POST — из тела, при PUT — из тела или из записи)
	if (value.workout_name === undefined) {
		return { error: 'Invalid workout_name: required' };
	}
	if (value.duration_min === undefined) {
		return { error: 'Invalid duration_min: required' };
	}
	if (value.type === undefined) {
		return { error: 'Invalid type: required' };
	}

	return { value: value };
}

// GET /api/workouts?type=cardio&order=desc
router.get('/', (req, res) => {
	const type = req.query.type;
	const order = req.query.order;

	if (type !== undefined && (typeof type !== 'string' || !repo.TYPES.includes(type))) {
		return res.status(400).json({ error: 'Invalid type: must be one of ' + repo.TYPES.join(', ') });
	}
	if (order !== undefined && order !== 'asc' && order !== 'desc') {
		return res.status(400).json({ error: 'Invalid order: must be asc or desc' });
	}

	res.json(repo.getAll({ type: type, order: order }));
});

// GET /api/workouts/:id
router.get('/:id', (req, res) => {
	const id = parseId(req.params.id);
	const workout = id === null ? undefined : repo.getById(id);
	if (!workout) {
		return res.status(404).json({ error: 'Workout not found' });
	}
	res.json(workout);
});

// POST /api/workouts
router.post('/', (req, res) => {
	const result = validate(req.body, null);
	if (result.error) {
		return res.status(400).json({ error: result.error });
	}
	res.status(201).json(repo.create(result.value));
});

// PUT /api/workouts/:id
router.put('/:id', (req, res) => {
	const id = parseId(req.params.id);
	const current = id === null ? undefined : repo.getById(id);
	if (!current) {
		return res.status(404).json({ error: 'Workout not found' });
	}

	const result = validate(req.body, current);
	if (result.error) {
		return res.status(400).json({ error: result.error });
	}
	res.json(repo.update(id, result.value));
});

// DELETE /api/workouts/:id
router.delete('/:id', (req, res) => {
	const id = parseId(req.params.id);
	if (id === null || !repo.remove(id)) {
		return res.status(404).json({ error: 'Workout not found' });
	}
	res.json({ message: 'Workout deleted', id: id });
});

module.exports = router;
