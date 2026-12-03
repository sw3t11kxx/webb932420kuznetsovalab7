'use strict';

/*
 * ЛР №7. Подключение к базе данных SQLite и создание таблицы workouts.
 * Используется встроенный в Node.js модуль node:sqlite (Node 22.13 и новее),
 * поэтому отдельных библиотек устанавливать не нужно.
 */

const fs = require('fs');
const path = require('path');

let DatabaseSync;
try {
	({ DatabaseSync } = require('node:sqlite'));
} catch (error) {
	console.error(
		'Не найден модуль node:sqlite. Нужен Node.js версии 22.13 или новее, ' +
		'у вас: ' + process.version + '. Скачайте LTS-версию на nodejs.org.'
	);
	process.exit(1);
}

// Файл базы создаётся автоматически в папке data (для тестов можно задать :memory:)
const DB_DIR = path.join(__dirname, 'data');
let dbFile = process.env.DB_FILE;
if (!dbFile) {
	fs.mkdirSync(DB_DIR, { recursive: true });
	dbFile = path.join(DB_DIR, 'workouts.db');
}

const db = new DatabaseSync(dbFile);

// Таблица workouts: id, workout_name, duration_min, type (cardio, strength, yoga)
db.exec(`
	CREATE TABLE IF NOT EXISTS workouts (
		id            INTEGER PRIMARY KEY AUTOINCREMENT,
		workout_name  TEXT    NOT NULL,
		duration_min  INTEGER NOT NULL CHECK (duration_min > 0),
		type          TEXT    NOT NULL CHECK (type IN ('cardio', 'strength', 'yoga'))
	)
`);

// Если таблица пустая — добавляем несколько тренировок для примера
const row = db.prepare('SELECT COUNT(*) AS count FROM workouts').get();
if (row.count === 0) {
	const insert = db.prepare(
		'INSERT INTO workouts (workout_name, duration_min, type) VALUES (?, ?, ?)'
	);
	insert.run('Утренняя пробежка', 30, 'cardio');
	insert.run('Силовая на всё тело', 60, 'strength');
	insert.run('Йога для спины', 45, 'yoga');
	insert.run('Велотренажёр', 40, 'cardio');
}

module.exports = db;
