'use strict';

/*
 * ЛР №7. CRUD-функции для таблицы workouts (работа только с базой данных,
 * без Express). Проверка входных данных делается в routes/workouts.js.
 */

const db = require('./db');

const TYPES = ['cardio', 'strength', 'yoga'];

// READ (список): фильтр по type, сортировка по длительности, агрегация SUM
function getAll(options) {
	const type = options && options.type;
	const order = options && options.order === 'desc' ? 'DESC' : 'ASC';

	const where = type ? 'WHERE type = ?' : '';
	const params = type ? [type] : [];

	const workouts = db
		.prepare(
			'SELECT id, workout_name, duration_min, type FROM workouts ' +
			where + ' ORDER BY duration_min ' + order + ', id ASC'
		)
		.all(...params);

	// Агрегация на стороне БД: количество и суммарная длительность
	const total = db
		.prepare(
			'SELECT COUNT(*) AS count, COALESCE(SUM(duration_min), 0) AS total ' +
			'FROM workouts ' + where
		)
		.get(...params);

	return {
		count: total.count,
		totalDurationMin: total.total,
		workouts: workouts
	};
}

// READ (одна запись): вернёт объект или undefined, если такой записи нет
function getById(id) {
	return db
		.prepare('SELECT id, workout_name, duration_min, type FROM workouts WHERE id = ?')
		.get(id);
}

// CREATE
function create(data) {
	const result = db
		.prepare('INSERT INTO workouts (workout_name, duration_min, type) VALUES (?, ?, ?)')
		.run(data.workout_name, data.duration_min, data.type);
	return getById(Number(result.lastInsertRowid));
}

// UPDATE: вернёт обновлённую запись или undefined, если id не найден
function update(id, data) {
	const result = db
		.prepare('UPDATE workouts SET workout_name = ?, duration_min = ?, type = ? WHERE id = ?')
		.run(data.workout_name, data.duration_min, data.type, id);
	if (result.changes === 0) {
		return undefined;
	}
	return getById(id);
}

// DELETE: true, если запись была удалена
function remove(id) {
	const result = db.prepare('DELETE FROM workouts WHERE id = ?').run(id);
	return result.changes > 0;
}

module.exports = { TYPES, getAll, getById, create, update, remove };
