'use strict';

/*
 * Лабораторные работы №6 и №7: сервер на Express, PWA, база данных SQLite.
 * Вариант 18: «Статистика посещений» (ЛР 6) и «Тренировки и упражнения» (ЛР 7).
 *
 * Маршруты:
 *   GET /            — главная страница (public/index.html)
 *   GET /about       — страница «О себе» (public/about.html)
 *   GET /api/stats   — JSON со счётчиком запросов к этому маршруту
 *   GET /workouts    — страница «Тренировки» (public/workouts.html)
 *   /api/workouts    — REST API с CRUD над таблицей SQLite (ЛР №7)
 * Остальные файлы (CSS, JS, картинки, manifest.json, sw.js) отдаются
 * как статика из папки public.
 */

const express = require('express');
const path = require('path');
const workoutsRouter = require('./routes/workouts');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Счётчик хранится в переменных (в памяти): при перезапуске сервера обнуляется
let totalRequests = 0;
let lastRequest = null;

// Разбор JSON в теле запросов (нужен для POST и PUT)
app.use(express.json());

// ----- Логирование каждого запроса в консоль -----
app.use((req, res, next) => {
	const hasQuery = Object.keys(req.query).length > 0;
	console.log(
		'[' + new Date().toISOString() + '] ' + req.method + ' ' + req.path +
		(hasQuery ? ' query: ' + JSON.stringify(req.query) : '')
	);
	next();
});

// ----- Маршруты -----

// Главная
app.get('/', (req, res) => {
	res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// О себе
app.get('/about', (req, res) => {
	res.sendFile(path.join(PUBLIC_DIR, 'about.html'));
});

// Страница тренировок (ЛР №7)
app.get('/workouts', (req, res) => {
	res.sendFile(path.join(PUBLIC_DIR, 'workouts.html'));
});

// REST API тренировок (ЛР №7): CRUD над базой SQLite
app.use('/api/workouts', workoutsRouter);

// Статистика: каждый запрос увеличивает счётчик
// Дополнительно (query-параметр): /api/stats?reset=true обнуляет счётчик
app.get('/api/stats', (req, res) => {
	if (req.query.reset === 'true') {
		totalRequests = 0;
	}

	totalRequests += 1;
	lastRequest = new Date().toISOString();

	res.set('Cache-Control', 'no-store'); // чтобы браузер не кешировал счётчик
	res.json({
		totalRequests: totalRequests,
		lastRequest: lastRequest,
		endpoint: '/api/stats'
	});
});

// ----- Статические файлы из папки public -----
app.use(express.static(PUBLIC_DIR));

// ----- 404: маршрут не найден -----
app.use((req, res) => {
	if (req.path.startsWith('/api/')) {
		return res.status(404).json({ error: 'Not found' });
	}
	res.status(404).type('html').send(
		'<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">' +
		'<title>404</title></head><body>' +
		'<h1>404 — страница не найдена</h1><p><a href="/">На главную</a></p>' +
		'</body></html>'
	);
});

// ----- Обработка непредвиденных ошибок -----
app.use((err, req, res, next) => {
	// Некорректный JSON в теле запроса
	if (err.type === 'entity.parse.failed') {
		return res.status(400).json({ error: 'Invalid JSON' });
	}
	console.error('Ошибка сервера:', err);
	res.status(500).json({ error: 'Internal server error' });
});

// ----- Запуск (с обработкой занятого порта) -----
function start() {
	const server = app.listen(PORT, () => {
		console.log('Server started on port ' + PORT);
		console.log('Откройте в браузере: http://localhost:' + PORT);
	});

	server.on('error', (err) => {
		if (err.code === 'EADDRINUSE') {
			console.error('Порт ' + PORT + ' уже занят. Закройте другую программу или запустите с другим портом.');
		} else {
			console.error('Не удалось запустить сервер:', err);
		}
		process.exit(1);
	});
}

// Сервер запускается командой npm start; при подключении из тестов — нет
if (require.main === module) {
	start();
}

module.exports = app;
