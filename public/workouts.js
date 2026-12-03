'use strict';

/*
 * ЛР №7: страница «Тренировки». Работает с REST API /api/workouts:
 * GET (список с фильтром и сортировкой), POST, PUT, DELETE.
 */
(function () {
	var API = '/api/workouts';
	var TYPE_LABELS = { cardio: 'Кардио', strength: 'Силовая', yoga: 'Йога' };

	function byId(id) {
		var element = document.getElementById(id);
		if (!element) {
			console.error('Элемент не найден: #' + id);
		}
		return element;
	}

	var form = byId('workout-form');
	var nameInput = byId('name-input');
	var durationInput = byId('duration-input');
	var typeSelect = byId('type-select');
	var submitBtn = byId('submit-btn');
	var cancelBtn = byId('cancel-btn');
	var message = byId('message');
	var filterType = byId('filter-type');
	var sortOrder = byId('sort-order');
	var summary = byId('summary');
	var tableBody = byId('table-body');
	var emptyMessage = byId('empty-message');

	if (!form || !nameInput || !durationInput || !typeSelect || !submitBtn || !cancelBtn ||
		!message || !filterType || !sortOrder || !summary || !tableBody || !emptyMessage) {
		console.error('Скрипт не запущен: на странице нет нужных элементов.');
		return;
	}

	var editingId = null; // id редактируемой тренировки (null — режим добавления)

	function showMessage(text, isError) {
		message.textContent = text;
		message.style.color = isError ? 'var(--color-accent)' : '';
		message.style.fontWeight = isError ? 'bold' : '';
	}

	// Запрос к API: возвращает данные или бросает Error с текстом ошибки сервера
	function request(url, options) {
		return fetch(url, options).then(function (response) {
			return response.json().catch(function () { return {}; }).then(function (data) {
				if (!response.ok) {
					throw new Error(data.error || ('Ошибка HTTP ' + response.status));
				}
				return data;
			});
		});
	}

	function handleError(error) {
		console.error(error);
		if (error instanceof TypeError) {
			showMessage('Нет связи с сервером (возможно, офлайн-режим).', true);
		} else {
			showMessage('Ошибка: ' + error.message, true);
		}
	}

	// ----- READ -----
	function loadList() {
		var params = new URLSearchParams();
		if (filterType.value) { params.set('type', filterType.value); }
		params.set('order', sortOrder.value);

		return request(API + '?' + params.toString())
			.then(function (data) {
				renderRows(data.workouts);
				summary.textContent =
					'Тренировок: ' + data.count + '. Суммарная длительность: ' + data.totalDurationMin + ' мин.';
			})
			.catch(function (error) {
				summary.textContent = 'Не удалось загрузить список.';
				handleError(error);
			});
	}

	function renderRows(workouts) {
		tableBody.textContent = '';
		emptyMessage.hidden = workouts.length > 0;

		workouts.forEach(function (workout) {
			var row = document.createElement('tr');

			[workout.id, workout.workout_name, TYPE_LABELS[workout.type] || workout.type, workout.duration_min]
				.forEach(function (value) {
					var cell = document.createElement('td');
					cell.textContent = String(value);
					row.appendChild(cell);
				});

			var actions = document.createElement('td');

			var editBtn = document.createElement('button');
			editBtn.type = 'button';
			editBtn.className = 'btn-secondary small-btn';
			editBtn.textContent = 'Изменить';
			editBtn.setAttribute('aria-label', 'Изменить тренировку «' + workout.workout_name + '»');
			editBtn.addEventListener('click', function () { startEdit(workout); });

			var deleteBtn = document.createElement('button');
			deleteBtn.type = 'button';
			deleteBtn.className = 'btn-secondary small-btn';
			deleteBtn.textContent = 'Удалить';
			deleteBtn.setAttribute('aria-label', 'Удалить тренировку «' + workout.workout_name + '»');
			deleteBtn.addEventListener('click', function () { deleteWorkout(workout); });

			actions.appendChild(editBtn);
			actions.appendChild(deleteBtn);
			row.appendChild(actions);

			tableBody.appendChild(row);
		});
	}

	// ----- CREATE / UPDATE -----
	function resetForm() {
		editingId = null;
		form.reset();
		submitBtn.textContent = 'Добавить';
		cancelBtn.hidden = true;
		document.getElementById('form-title').textContent = 'Добавить тренировку';
	}

	function startEdit(workout) {
		editingId = workout.id;
		nameInput.value = workout.workout_name;
		durationInput.value = workout.duration_min;
		typeSelect.value = workout.type;
		submitBtn.textContent = 'Сохранить изменения';
		cancelBtn.hidden = false;
		document.getElementById('form-title').textContent = 'Изменить тренировку №' + workout.id;
		showMessage('', false);
		nameInput.focus();
	}

	form.addEventListener('submit', function (event) {
		event.preventDefault();

		var payload = {
			workout_name: nameInput.value,
			duration_min: durationInput.value === '' ? null : Number(durationInput.value),
			type: typeSelect.value
		};

		var url = editingId === null ? API : API + '/' + editingId;
		var method = editingId === null ? 'POST' : 'PUT';
		var done = editingId === null ? 'Тренировка добавлена.' : 'Изменения сохранены.';

		request(url, {
			method: method,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		})
			.then(function () {
				resetForm();
				showMessage(done, false);
				return loadList();
			})
			.catch(handleError);
	});

	cancelBtn.addEventListener('click', function () {
		resetForm();
		showMessage('', false);
	});

	// ----- DELETE -----
	function deleteWorkout(workout) {
		if (!confirm('Удалить тренировку «' + workout.workout_name + '»?')) {
			return;
		}
		request(API + '/' + workout.id, { method: 'DELETE' })
			.then(function () {
				if (editingId === workout.id) { resetForm(); }
				showMessage('Тренировка удалена.', false);
				return loadList();
			})
			.catch(handleError);
	}

	filterType.addEventListener('change', loadList);
	sortOrder.addEventListener('change', loadList);

	loadList();
})();
