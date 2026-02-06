
                              // Основные переменные
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthElement = document.getElementById('current-month');
const selectedDateElement = document.getElementById('selected-date');
const tasksContainer = document.getElementById('tasks-container');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const addTaskBtn = document.getElementById('add-task');
const currentTimeElement = document.getElementById('current-time');

// Хранилище задач (в памяти)
const tasks = {};

// Текущая дата
let currentDate = new Date();
let selectedDate = new Date(); // Изначально выбрана текущая дата

// Инициализация приложения
function init() {
    renderCalendar();
    renderSelectedDate();
    renderTasks();
    updateTime();
    setupEventListeners();
}

// Настройка обработчиков событий
function setupEventListeners() {
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });
    
    addTaskBtn.addEventListener('click', addTask);
    
    // Обновление времени каждую минуту
    setInterval(updateTime, 60000);
}

// Обновление текущего времени
function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ru-RU', { 
        hour: '2-digit', 
        minute: '2-digit'
    });
    currentTimeElement.textContent = timeString;
}

// Генерация календаря
function renderCalendar() {
    // Очистка календаря
    calendarGrid.innerHTML = '';
    
    // Заголовки дней недели
    const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    weekdays.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'calendar-day-header';
        dayHeader.textContent = day;
        calendarGrid.appendChild(dayHeader);
    });
    
    // Установка первого дня месяца
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const firstDayIndex = firstDay.getDay() || 7; // Воскресенье будет 7
    
    // Обновление названия текущего месяца
    const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 
                      'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    currentMonthElement.textContent = `${monthNames[month]} ${year}`;
    
    // Добавление дней из предыдущего месяца
    for (let i = firstDayIndex - 1; i > 0; i--) {
        const prevDate = new Date(year, month, -i + 1);
        createCalendarDay(prevDate, true);
    }
    
    // Добавление дней текущего месяца
    for (let i = 1; i <= daysInMonth; i++) {
        const dayDate = new Date(year, month, i);
        const isToday = isSameDate(dayDate, new Date());
        const isSelected = isSameDate(dayDate, selectedDate);
        createCalendarDay(dayDate, false, isToday, isSelected);
    }
    
    // Добавление дней из следующего месяца
    const daysAdded = firstDayIndex - 1 + daysInMonth;
    const daysRemaining = 42 - daysAdded; // 6 rows * 7 days = 42
    
    for (let i = 1; i <= daysRemaining; i++) {
        const nextDate = new Date(year, month + 1, i);
        createCalendarDay(nextDate, true);
    }
}

// Создание элемента дня календаря
function createCalendarDay(date, isOtherMonth = false, isToday = false, isSelected = false) {
    const dayElement = document.createElement('div');
    dayElement.className = 'calendar-day';
    
    if (isOtherMonth) {
        dayElement.classList.add('other-month');
    }
    
    if (isToday) {
        dayElement.classList.add('today');
    }
    
    if (isSelected) {
        dayElement.classList.add('selected');
    }
    
    // Проверка наличия задач
    const dateKey = formatDateKey(date);
    if (tasks[dateKey] && tasks[dateKey].length > 0) {
        dayElement.classList.add('has-tasks');
    }
    
    dayElement.textContent = date.getDate();
    
    // Добавление события клика
    dayElement.addEventListener('click', () => {
        selectedDate = new Date(date);
        document.querySelectorAll('.calendar-day').forEach(day => {
            day.classList.remove('selected');
        });
        dayElement.classList.add('selected');
        renderSelectedDate();
        renderTasks();
    });
    
    calendarGrid.appendChild(dayElement);
}

// Отображение выбранной даты
function renderSelectedDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    selectedDateElement.textContent = selectedDate.toLocaleDateString('ru-RU', options)
        .replace(/^\w/, c => c.toUpperCase());
}

// Отображение задач на выбранный день
function renderTasks() {
    const dateKey = formatDateKey(selectedDate);
    tasksContainer.innerHTML = '';
    
    if (!tasks[dateKey] || tasks[dateKey].length === 0) {
        tasksContainer.innerHTML = `
            <div class="empty-state">
                <div>🕗</div>
                <p>Нет запланированных задач на этот день</p>
            </div>
        `;
        return;
    }
    
    // Сортировка задач по времени
    const sortedTasks = [...tasks[dateKey]].sort((a, b) => 
        a.time.localeCompare(b.time)
    );
    
    sortedTasks.forEach((task, index) => {
        const taskElement = document.createElement('div');
        taskElement.className = 'task-item';
        taskElement.innerHTML = `
            <div class="task-time">${task.time}</div>
            <div class="task-description">${escapeHtml(task.description)}</div>
            <button class="delete-btn" data-index="${index}">×</button>
        `;
        tasksContainer.appendChild(taskElement);
    });
    
    // Добавление обработчиков для кнопок удаления
    document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const index = e.target.getAttribute('data-index');
            deleteTask(dateKey, index);
        });
    });
}

// Добавление новой задачи
function addTask() {
    const timeInput = document.getElementById('task-time');
    const descriptionInput = document.getElementById('task-description');
    const time = timeInput.value;
    const description = descriptionInput.value.trim();
    
    if (!description) {
        alert('Пожалуйста, введите описание задачи');
        return;
    }
    
    const dateKey = formatDateKey(selectedDate);
    
    if (!tasks[dateKey]) {
        tasks[dateKey] = [];
    }
    
    tasks[dateKey].push({ time, description });
    
    // Очистка формы
    descriptionInput.value = '';
    timeInput.value = '09:00';
    
    // Обновление отображения
    renderTasks();
    renderCalendar(); // Обновление календаря для отображения индикатора задач
}

// Удаление задачи
function deleteTask(dateKey, index) {
    if (tasks[dateKey]) {
        tasks[dateKey].splice(index, 1);
        
        // Удаление пустого массива
        if (tasks[dateKey].length === 0) {
            delete tasks[dateKey];
        }
        
        renderTasks();
        renderCalendar(); // Обновление календаря
    }
}

// Форматирование даты в ключ (ГГГГ-ММ-ДД)
function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Проверка, являются ли две даты одним днем
function isSameDate(date1, date2) {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

// Экранирование HTML для безопасности
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Инициализация приложения при загрузке
document.addEventListener('DOMContentLoaded', init);


                    