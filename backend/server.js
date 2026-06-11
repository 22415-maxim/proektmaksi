const express = require('express');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API Routes

// 1. Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ 
      status: 'UP', 
      database: 'CONNECTED', 
      message: 'FitLog API is running and connected to database.' 
    });
  } catch (err) {
    res.status(500).json({ 
      status: 'DOWN', 
      database: 'ERROR', 
      message: err.message 
    });
  }
});

// 2. Get all workouts
app.get('/api/workouts', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM workouts ORDER BY workout_date DESC, id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching workouts:', err.message);
    res.status(500).json({ error: 'Server error retrieving workouts.' });
  }
});

// 3. Add a new workout
app.post('/api/workouts', async (req, res) => {
  const { exercise_name, workout_type, sets, reps, weight, duration_minutes, workout_date } = req.body;

  // Simple validation
  if (!exercise_name || !workout_type || !sets || !reps || weight === undefined || !duration_minutes) {
    return res.status(400).json({ error: 'Please provide all required fields.' });
  }

  try {
    const finalDate = workout_date ? new Date(workout_date) : new Date();
    const queryText = `
      INSERT INTO workouts (exercise_name, workout_type, sets, reps, weight, duration_minutes, workout_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const values = [
      exercise_name, 
      workout_type, 
      parseInt(sets), 
      parseInt(reps), 
      parseFloat(weight), 
      parseInt(duration_minutes), 
      finalDate
    ];
    
    const result = await db.query(queryText, values);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error saving workout:', err.message);
    res.status(500).json({ error: 'Server error saving workout.' });
  }
});

// 4. Delete a workout
app.delete('/api/workouts/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM workouts WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Workout not found.' });
    }
    res.json({ message: 'Workout deleted successfully.', workout: result.rows[0] });
  } catch (err) {
    console.error('Error deleting workout:', err.message);
    res.status(500).json({ error: 'Server error deleting workout.' });
  }
});

// 5. Aggregated statistics for Chart.js dashboard
app.get('/api/stats', async (req, res) => {
  try {
    // A. Summary stats (Total workouts, total duration, total volume in kg)
    const summaryQuery = `
      SELECT 
        COUNT(*)::int as total_workouts,
        COALESCE(SUM(duration_minutes), 0)::int as total_duration,
        COALESCE(SUM(weight * sets * reps), 0)::float as total_volume
      FROM workouts
    `;
    const summaryRes = await db.query(summaryQuery);

    // B. Group by workout type (for Doughnut chart distribution)
    const typesQuery = `
      SELECT workout_type, COUNT(*)::int as count 
      FROM workouts 
      GROUP BY workout_type
    `;
    const typesRes = await db.query(typesQuery);

    // C. Recent 7 workouts volume history (for Line/Bar progress chart)
    const historyQuery = `
      SELECT TO_CHAR(workout_date, 'YYYY-MM-DD') as date, COALESCE(SUM(weight * sets * reps), 0)::float as volume, COUNT(*)::int as count
      FROM workouts
      GROUP BY workout_date
      ORDER BY workout_date DESC
      LIMIT 7
    `;
    const historyRes = await db.query(historyQuery);

    res.json({
      summary: summaryRes.rows[0],
      types: typesRes.rows,
      history: historyRes.rows.reverse() // chronological order for line chart
    });
  } catch (err) {
    console.error('Error generating stats:', err.message);
    res.status(500).json({ error: 'Server error generating statistics.' });
  }
});

// Connect to DB and then start the API server
const start = async () => {
  await db.connectWithRetry();
  app.listen(PORT, () => {
    console.log(`FitLog Backend listening on port ${PORT}`);
  });
};

start();
