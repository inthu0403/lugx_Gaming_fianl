// analytics-service/app.js
const express = require('express');
const { ClickHouse } = require('clickhouse');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3003;

// ClickHouse connection
const clickhouse = new ClickHouse({
  url: process.env.CLICKHOUSE_URL || 'http://clickhouse:8123',
  port: process.env.CLICKHOUSE_PORT || 8123,
  debug: false,
  basicAuth: {
    username: process.env.CLICKHOUSE_USER || 'default',
    password: process.env.CLICKHOUSE_PASSWORD || '',
  },
  isUseGzip: true,
  format: "json",
  config: {
    session_timeout: 60,
    output_format_json_quote_64bit_integers: 0,
    enable_http_compression: 0,
    database: process.env.CLICKHOUSE_DB || 'default',
  },
});

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'analytics-service' });
});

// Track page view
app.post('/analytics/pageview', async (req, res) => {
  try {
    const { page_url, session_id, user_agent, referrer } = req.body;
    
    await clickhouse.insert('INSERT INTO analytics', [{
      timestamp: new Date().toISOString(),
      event_type: 'pageview',
      page_url: page_url || '',
      session_id: session_id || '',
      user_agent: user_agent || '',
      data: JSON.stringify({ referrer })
    }]);
    
    res.json({ success: true, message: 'Page view tracked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to track page view' });
  }
});

// Track click event
app.post('/analytics/click', async (req, res) => {
  try {
    const { page_url, session_id, user_agent, element, element_text } = req.body;
    
    await clickhouse.insert('INSERT INTO analytics', [{
      timestamp: new Date().toISOString(),
      event_type: 'click',
      page_url: page_url || '',
      session_id: session_id || '',
      user_agent: user_agent || '',
      data: JSON.stringify({ element, element_text })
    }]);
    
    res.json({ success: true, message: 'Click tracked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to track click' });
  }
});

// Track scroll depth
app.post('/analytics/scroll', async (req, res) => {
  try {
    const { page_url, session_id, user_agent, scroll_depth } = req.body;
    
    await clickhouse.insert('INSERT INTO analytics', [{
      timestamp: new Date().toISOString(),
      event_type: 'scroll',
      page_url: page_url || '',
      session_id: session_id || '',
      user_agent: user_agent || '',
      data: JSON.stringify({ scroll_depth })
    }]);
    
    res.json({ success: true, message: 'Scroll depth tracked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to track scroll' });
  }
});

// Get analytics summary
app.get('/analytics/summary', async (req, res) => {
  try {
    const result = await clickhouse.query(`
      SELECT 
        event_type,
        COUNT(*) as count,
        COUNT(DISTINCT session_id) as unique_sessions,
        toDate(timestamp) as date
      FROM analytics 
      WHERE timestamp >= now() - INTERVAL 7 DAY
      GROUP BY event_type, date
      ORDER BY date DESC, count DESC
    `).toPromise();
    
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get analytics summary' });
  }
});

// Get page views by page
app.get('/analytics/pageviews', async (req, res) => {
  try {
    const result = await clickhouse.query(`
      SELECT 
        page_url,
        COUNT(*) as views,
        COUNT(DISTINCT session_id) as unique_visitors
      FROM analytics 
      WHERE event_type = 'pageview' 
        AND timestamp >= now() - INTERVAL 7 DAY
      GROUP BY page_url
      ORDER BY views DESC
      LIMIT 20
    `).toPromise();
    
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get page views' });
  }
});

// Initialize database
const initDb = async () => {
  try {
    await clickhouse.query(`
      CREATE TABLE IF NOT EXISTS analytics (
        timestamp DateTime64(3),
        event_type String,
        page_url String,
        session_id String,
        user_agent String,
        data String
      ) ENGINE = MergeTree()
      ORDER BY timestamp
    `).toPromise();
    
    console.log('ClickHouse analytics table initialized');
  } catch (err) {
    console.error('ClickHouse initialization error:', err);
  }
};

app.listen(port, () => {
  console.log(`Analytics service running on port ${port}`);
  setTimeout(initDb, 2000); // Wait for ClickHouse to be ready
});

module.exports = app;
