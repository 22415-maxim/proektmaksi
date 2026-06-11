-- FitLog Database Schema Initialization

CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    exercise_name VARCHAR(100) NOT NULL,
    workout_type VARCHAR(50) NOT NULL,
    sets INT NOT NULL,
    reps INT NOT NULL,
    weight NUMERIC(5,2) NOT NULL,
    duration_minutes INT NOT NULL,
    workout_date DATE DEFAULT CURRENT_DATE
);

-- Seed data for immediate visual charts and graphs
INSERT INTO workouts (exercise_name, workout_type, sets, reps, weight, duration_minutes, workout_date) VALUES
('Bench Press', 'Strength', 4, 10, 80.00, 45, CURRENT_DATE - INTERVAL '5 days'),
('Squats', 'Strength', 4, 8, 100.00, 50, CURRENT_DATE - INTERVAL '4 days'),
('Running 5K', 'Cardio', 1, 1, 0.00, 28, CURRENT_DATE - INTERVAL '4 days'),
('Deadlift', 'Strength', 3, 5, 120.00, 40, CURRENT_DATE - INTERVAL '3 days'),
('Bicep Curls', 'Strength', 3, 12, 15.00, 30, CURRENT_DATE - INTERVAL '2 days'),
('Cycling', 'Cardio', 1, 1, 0.00, 45, CURRENT_DATE - INTERVAL '2 days'),
('Overhead Press', 'Strength', 4, 8, 50.00, 35, CURRENT_DATE - INTERVAL '1 day'),
('Yoga Session', 'Flexibility', 1, 1, 0.00, 50, CURRENT_DATE),
('Treadmill Run', 'Cardio', 1, 1, 0.00, 20, CURRENT_DATE);
