# Лабораторные работы №6 и №7. Express, PWA, SQLite

Кузнецова Светлана.
ЛР №6 — вариант 18 «Статистика посещений».
ЛР №7 — вариант 18 «Тренировки и упражнения» (CRUD над базой SQLite).

## Требования и запуск

Нужен Node.js версии **22.13 или новее** (LTS с nodejs.org). SQLite используется
встроенный в Node (`node:sqlite`), отдельных библиотек для базы ставить не нужно.

```
npm install
npm start
```

Откройте http://localhost:3000. Страница с тренировками: http://localhost:3000/workouts

При старте Node может написать `ExperimentalWarning: SQLite is an experimental feature` —
это предупреждение самого Node, на работу оно не влияет.

Автоматическая проверка API: `npm test`.

## База данных

Файл `data/workouts.db` создаётся автоматически при первом запуске (в Git не попадает).
Таблица `workouts`:

| Поле | Тип | Ограничения |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| workout_name | TEXT | NOT NULL |
| duration_min | INTEGER | NOT NULL, CHECK (duration_min > 0) |
| type | TEXT | NOT NULL, одно из: cardio, strength, yoga |

## REST API (ЛР №7)

| Метод и маршрут | Что делает | Ответ |
|---|---|---|
| `GET /api/workouts` | список, сортировка по длительности | `{ count, totalDurationMin, workouts: [...] }` |
| `GET /api/workouts?type=cardio` | фильтр по типу | то же, сумма считается по отфильтрованным |
| `GET /api/workouts?order=desc` | сортировка по убыванию (по умолчанию `asc`) | то же |
| `GET /api/workouts/:id` | одна тренировка | объект или 404 |
| `POST /api/workouts` | создать | 201 и созданный объект |
| `PUT /api/workouts/:id` | обновить (можно передать часть полей) | обновлённый объект |
| `DELETE /api/workouts/:id` | удалить | `{ message, id }` |

Тело POST/PUT: `{ "workout_name": "Бег", "duration_min": 30, "type": "cardio" }`

Ошибки (всегда JSON `{ "error": "..." }`):

- `duration_min` не целое число или `<= 0` → **400**
- пустое `workout_name`, неизвестный `type` или `order`, некорректный JSON → **400**
- тренировка с таким id не найдена → **404**

Суммарная длительность (`totalDurationMin`) считается в базе запросом `SUM(duration_min)`.

## Маршруты ЛР №6

`GET /`, `GET /about`, `GET /api/stats` (счётчик запросов в памяти), статика из `public`,
манифест и service worker (PWA, офлайн-режим).

## Структура

```
├── server.js              сервер Express, маршруты
├── db.js                  подключение к SQLite, создание таблицы
├── workoutsRepo.js        CRUD-функции (работа с БД)
├── routes/workouts.js     REST-маршруты и валидация
├── test/api.test.js       автотесты API
├── package.json
├── package-lock.json
├── .gitignore
└── public/
    ├── index.html, about.html, workouts.html
    ├── style.css, script.js, workouts.js, pwa.js
    ├── sw.js, manifest.json
    └── images/
```
