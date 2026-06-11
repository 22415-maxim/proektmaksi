// FitLog Frontend Application Controller

const API_BASE = '/api'; // Handled via Nginx reverse proxy

// State
let workouts = [];
let typeChart = null;
let historyChart = null;

// DOM Elements
const apiStatusBadge = document.getElementById('api-status-badge');
const apiStatusText = document.getElementById('api-status-text');
const workoutsTableBody = document.getElementById('workouts-table-body');
const workoutForm = document.getElementById('workout-form');
const workoutTypeSelect = document.getElementById('workout-type');
const strengthInputs = document.getElementById('strength-inputs');
const setsInput = document.getElementById('sets');
const repsInput = document.getElementById('reps');
const weightInput = document.getElementById('weight');
const durationInput = document.getElementById('duration');
const exerciseInput = document.getElementById('exercise-name');
const dateInput = document.getElementById('workout-date');
const logCountBadge = document.getElementById('log-count');

// Stats DOM Elements
const statTotalWorkouts = document.getElementById('stat-total-workouts');
const statTotalDuration = document.getElementById('stat-total-duration');
const statTotalVolume = document.getElementById('stat-total-volume');

// Toast Element
const toastEl = document.getElementById('toast');
const toastMsg = document.getElementById('toast-message');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;

    // Load initial data
    checkApiHealth();
    fetchData();

    // Event Listeners
    workoutTypeSelect.addEventListener('change', handleTypeChange);
    workoutForm.addEventListener('submit', handleFormSubmit);

    // Initial Icons render
    lucide.createIcons();
});

// Toast Notifications Helper
function showToast(message, type = 'success') {
    toastMsg.textContent = message;
    
    // Icon mapping
    const iconEl = document.getElementById('toast-icon');
    if (type === 'error') {
        iconEl.setAttribute('data-lucide', 'alert-circle');
        toastEl.style.borderLeftColor = 'var(--color-danger)';
    } else {
        iconEl.setAttribute('data-lucide', 'check-circle');
        toastEl.style.borderLeftColor = 'var(--color-success)';
    }
    
    lucide.createIcons();
    toastEl.classList.remove('hidden');

    setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 3000);
}

// Toggle inputs based on workout type
function handleTypeChange() {
    const type = workoutTypeSelect.value;
    if (type === 'Strength') {
        strengthInputs.style.display = 'grid';
        setsInput.required = true;
        repsInput.required = true;
        weightInput.required = true;
        // Restore defaults
        setsInput.value = '3';
        repsInput.value = '10';
        weightInput.value = '60';
    } else {
        // Cardio, Flexibility etc. don't typically require sets, reps, weight
        strengthInputs.style.display = 'none';
        setsInput.required = false;
        repsInput.required = false;
        weightInput.required = false;
        // Set dummy values for DB validation
        setsInput.value = '1';
        repsInput.value = '1';
        weightInput.value = '0';
    }
}

// Check if API and Database are healthy
async function checkApiHealth() {
    const dot = apiStatusBadge.querySelector('.status-dot');
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();
        
        if (data.status === 'UP' && data.database === 'CONNECTED') {
            dot.className = 'status-dot status-online';
            apiStatusText.textContent = 'API свързано';
        } else {
            throw new Error('Database disconnected');
        }
    } catch (error) {
        dot.className = 'status-dot status-offline';
        apiStatusText.textContent = 'API офлайн';
        console.error('API connection failure:', error);
    }
}

// Fetch all workouts and stats
async function fetchData() {
    try {
        await Promise.all([
            loadWorkouts(),
            loadStats()
        ]);
    } catch (err) {
        console.error('Error fetching dashboard data:', err);
    }
}

// Load Workouts from Database
async function loadWorkouts() {
    try {
        const response = await fetch(`${API_BASE}/workouts`);
        if (!response.ok) throw new Error('Failed to load workouts');
        
        workouts = await response.json();
        renderWorkoutsTable();
    } catch (err) {
        console.error(err);
        showToast('Възникна грешка при зареждане на тренировките', 'error');
    }
}

// Render Workouts in HTML Table
function renderWorkoutsTable() {
    logCountBadge.textContent = `${workouts.length} записани`;

    if (workouts.length === 0) {
        workoutsTableBody.innerHTML = `
            <tr class="empty-state-row">
                <td colspan="8" class="empty-state">
                    <i data-lucide="dumbbell" class="empty-icon"></i>
                    <p>Все още няма добавени тренировки. Започнете сега!</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }

    workoutsTableBody.innerHTML = workouts.map(w => {
        const dateStr = new Date(w.workout_date).toLocaleDateString('bg-BG', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });

        // Calculate total volume (weight * sets * reps)
        const totalVolume = w.workout_type === 'Strength' ? (w.weight * w.sets * w.reps) : 0;
        const volumeDisplay = totalVolume > 0 ? `${totalVolume} кг` : '—';
        const weightDisplay = w.workout_type === 'Strength' ? `${w.weight} кг` : '—';
        const setsRepsDisplay = w.workout_type === 'Strength' ? `${w.sets} x ${w.reps}` : '—';

        // Badge design class mapping
        const badgeClass = `badge-${w.workout_type.toLowerCase()}`;

        return `
            <tr>
                <td>${dateStr}</td>
                <td style="font-weight: 600; color: #fff;">${escapeHtml(w.exercise_name)}</td>
                <td><span class="type-badge ${badgeClass}">${w.workout_type}</span></td>
                <td>${setsRepsDisplay}</td>
                <td>${weightDisplay}</td>
                <td>${w.duration_minutes} мин</td>
                <td style="font-weight: 500; color: var(--color-cyan);">${volumeDisplay}</td>
                <td>
                    <button class="delete-btn" onclick="deleteWorkout(${w.id})" title="Изтрий">
                        <i data-lucide="trash-2"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    lucide.createIcons();
}

// Add a workout
async function handleFormSubmit(e) {
    e.preventDefault();

    const workoutData = {
        exercise_name: exerciseInput.value.trim(),
        workout_type: workoutTypeSelect.value,
        sets: parseInt(setsInput.value),
        reps: parseInt(repsInput.value),
        weight: parseFloat(weightInput.value),
        duration_minutes: parseInt(durationInput.value),
        workout_date: dateInput.value
    };

    try {
        const response = await fetch(`${API_BASE}/workouts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(workoutData)
        });

        if (!response.ok) throw new Error('API saving failed');

        const savedWorkout = await response.json();
        showToast(`Успешно добавихте "${savedWorkout.exercise_name}"!`);
        
        // Reset form name and duration
        exerciseInput.value = '';
        durationInput.value = '45';
        
        // Reload dashboard
        await fetchData();
        checkApiHealth();
    } catch (err) {
        console.error(err);
        showToast('Грешка при записване на тренировката', 'error');
    }
}

// Delete workout by ID
window.deleteWorkout = async function(id) {
    if (!confirm('Сигурни ли сте, че искате да изтриете този запис?')) return;

    try {
        const response = await fetch(`${API_BASE}/workouts/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Delete request failed');

        showToast('Записът беше изтрит успешно.');
        await fetchData();
        checkApiHealth();
    } catch (err) {
        console.error(err);
        showToast('Грешка при изтриване на записа', 'error');
    }
};

// Load Stats and Render Charts
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`);
        if (!response.ok) throw new Error('Failed to load stats');
        
        const stats = await response.json();

        // Render counters
        statTotalWorkouts.textContent = stats.summary.total_workouts;
        statTotalDuration.textContent = stats.summary.total_duration;
        statTotalVolume.textContent = Math.round(stats.summary.total_volume).toLocaleString();

        // Render charts
        renderTypeChart(stats.types);
        renderHistoryChart(stats.history);

    } catch (err) {
        console.error('Error loading stats:', err);
    }
}

// Render Doughnut Chart (Workout type distribution)
function renderTypeChart(typeData) {
    const ctx = document.getElementById('typeChart').getContext('2d');
    
    const labels = typeData.map(t => t.workout_type);
    const data = typeData.map(t => t.count);

    const colors = {
        'Strength': '#9d4edd',
        'Cardio': '#00f5d4',
        'Flexibility': '#f15bb5',
        'Balance': '#f1c40f',
        'Other': '#62688b'
    };

    const bgColors = labels.map(l => colors[l] || '#62688b');

    if (typeChart) {
        typeChart.data.labels = labels;
        typeChart.data.datasets[0].data = data;
        typeChart.data.datasets[0].backgroundColor = bgColors;
        typeChart.update();
        return;
    }

    typeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: bgColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#949ab8',
                        font: { family: 'Outfit', size: 12 }
                    }
                },
                title: {
                    display: true,
                    text: 'Разпределение по типове',
                    color: '#f1f2f6',
                    font: { family: 'Outfit', size: 14, weight: '600' },
                    padding: { bottom: 10 }
                }
            },
            cutout: '65%'
        }
    });
}

// Render Line Chart (Training volume history over the last 7 workout dates)
function renderHistoryChart(historyData) {
    const ctx = document.getElementById('historyChart').getContext('2d');

    const labels = historyData.map(h => {
        const parts = h.date.split('-');
        return `${parts[2]}.${parts[1]}`; // format as DD.MM
    });
    const volumes = historyData.map(h => h.volume);

    if (historyChart) {
        historyChart.data.labels = labels;
        historyChart.data.datasets[0].data = volumes;
        historyChart.update();
        return;
    }

    historyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Интензивност (Общ обем в кг)',
                data: volumes,
                borderColor: '#00f5d4',
                backgroundColor: 'rgba(0, 245, 212, 0.05)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointBackgroundColor: '#00f5d4',
                pointBorderColor: '#090a0f',
                pointBorderWidth: 2,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Вдигнат обем по дни (кг)',
                    color: '#f1f2f6',
                    font: { family: 'Outfit', size: 14, weight: '600' },
                    padding: { bottom: 10 }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#62688b', font: { family: 'Outfit' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#62688b', font: { family: 'Outfit' } }
                }
            }
        }
    });
}

// Utility to escape HTML strings
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
