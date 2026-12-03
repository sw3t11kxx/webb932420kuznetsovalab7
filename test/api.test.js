'use strict';

// Проверка REST API тренировок (запуск: npm test). База — во временной памяти.
process.env.DB_FILE = ':memory:';

const test = require('node:test');
const assert = require('node:assert');
const app = require('../server');

let server;
let base;

test.before(() => new Promise((resolve) => {
	server = app.listen(0, () => {
		base = 'http://localhost:' + server.address().port;
		resolve();
	});
}));

test.after(() => new Promise((resolve) => server.close(resolve)));

function call(method, url, body) {
	const options = { method: method, headers: {} };
	if (body !== undefined) {
		options.headers['Content-Type'] = 'application/json';
		options.body = typeof body === 'string' ? body : JSON.stringify(body);
	}
	return fetch(base + url, options).then(async (res) => ({ status: res.status, data: await res.json() }));
}

test('GET /api/workouts: список, сортировка по длительности и сумма', async () => {
	const { status, data } = await call('GET', '/api/workouts');
	assert.strictEqual(status, 200);
	assert.strictEqual(data.count, 4);
	assert.strictEqual(data.totalDurationMin, 30 + 60 + 45 + 40);
	const durations = data.workouts.map((w) => w.duration_min);
	assert.deepStrictEqual(durations, [30, 40, 45, 60]);
});

test('GET ?order=desc сортирует по убыванию', async () => {
	const { data } = await call('GET', '/api/workouts?order=desc');
	assert.deepStrictEqual(data.workouts.map((w) => w.duration_min), [60, 45, 40, 30]);
});

test('GET ?type=cardio фильтрует и считает сумму по фильтру', async () => {
	const { status, data } = await call('GET', '/api/workouts?type=cardio');
	assert.strictEqual(status, 200);
	assert.ok(data.workouts.every((w) => w.type === 'cardio'));
	assert.strictEqual(data.totalDurationMin, 70);
});

test('GET с неизвестным type → 400', async () => {
	const { status } = await call('GET', '/api/workouts?type=swim');
	assert.strictEqual(status, 400);
});

test('POST создаёт тренировку (201)', async () => {
	const { status, data } = await call('POST', '/api/workouts', { workout_name: 'Плавание', duration_min: 50, type: 'cardio' });
	assert.strictEqual(status, 201);
	assert.strictEqual(data.workout_name, 'Плавание');
	assert.ok(data.id > 0);
});

test('POST: duration_min <= 0 → 400', async () => {
	for (const bad of [0, -5, 1.5, 'abc', null]) {
		const { status, data } = await call('POST', '/api/workouts', { workout_name: 'X', duration_min: bad, type: 'yoga' });
		assert.strictEqual(status, 400, 'значение ' + bad);
		assert.ok(data.error);
	}
});

test('POST: пустое название, неверный тип, нет полей → 400', async () => {
	assert.strictEqual((await call('POST', '/api/workouts', { workout_name: '  ', duration_min: 10, type: 'yoga' })).status, 400);
	assert.strictEqual((await call('POST', '/api/workouts', { workout_name: 'A', duration_min: 10, type: 'box' })).status, 400);
	assert.strictEqual((await call('POST', '/api/workouts', {})).status, 400);
});

test('POST с некорректным JSON → 400', async () => {
	const { status, data } = await call('POST', '/api/workouts', '{broken');
	assert.strictEqual(status, 400);
	assert.strictEqual(data.error, 'Invalid JSON');
});

test('GET /api/workouts/:id: найден и не найден (404)', async () => {
	assert.strictEqual((await call('GET', '/api/workouts/1')).status, 200);
	assert.strictEqual((await call('GET', '/api/workouts/9999')).status, 404);
	assert.strictEqual((await call('GET', '/api/workouts/abc')).status, 404);
});

test('PUT обновляет запись, можно передать часть полей', async () => {
	const { status, data } = await call('PUT', '/api/workouts/1', { duration_min: 35 });
	assert.strictEqual(status, 200);
	assert.strictEqual(data.duration_min, 35);
	assert.strictEqual(data.workout_name, 'Утренняя пробежка');
});

test('PUT: duration_min <= 0 → 400, неверный id → 404', async () => {
	assert.strictEqual((await call('PUT', '/api/workouts/1', { duration_min: 0 })).status, 400);
	assert.strictEqual((await call('PUT', '/api/workouts/9999', { duration_min: 10 })).status, 404);
});

test('DELETE удаляет запись, повторное удаление → 404', async () => {
	assert.strictEqual((await call('DELETE', '/api/workouts/2')).status, 200);
	assert.strictEqual((await call('GET', '/api/workouts/2')).status, 404);
	assert.strictEqual((await call('DELETE', '/api/workouts/2')).status, 404);
});

test('Маршруты ЛР6 продолжают работать', async () => {
	const stats = await call('GET', '/api/stats');
	assert.strictEqual(stats.status, 200);
	assert.strictEqual(stats.data.endpoint, '/api/stats');
	const res = await fetch(base + '/workouts');
	assert.strictEqual(res.status, 200);
});
