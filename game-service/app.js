// game-service/app.js
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3001;

// PostgreSQL connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'postgres',
  database: process.env.DB_NAME || 'lugxdb',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'game-service' });
});

// Get all games
app.get('/games', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM games ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get game by ID
app.get('/games/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM games WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Create new game
app.post('/games', async (req, res) => {
  try {
    const { name, category, release_date, price } = req.body;
    const result = await pool.query(
      'INSERT INTO games (name, category, release_date, price) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, category, release_date, price]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Initialize database
const initDb = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS games (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        release_date DATE,
        price DECIMAL(10,2),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    // Insert sample data
    const checkData = await pool.query('SELECT COUNT(*) FROM games');
    if (parseInt(checkData.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO games (name, category, release_date, price) VALUES
        ('Call of Duty: Modern Warfare', 'Action', '2023-10-27', 59.99),
        ('FIFA 24', 'Sports', '2023-09-29', 69.99),
        ('Assassin''s Creed Mirage', 'Adventure', '2023-10-05', 49.99),
        ('Spider-Man 2', 'Action', '2023-10-20', 69.99)
      `);
    }
    console.log('Database initialized');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
};

app.listen(port, () => {
  console.log(`Game service running on port ${port}`);
  initDb();
});

module.exports = app;
