// tests/integration.test.js
const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost';
const GAME_SERVICE_URL = `${BASE_URL}:3001`;
const ORDER_SERVICE_URL = `${BASE_URL}:3002`;
const ANALYTICS_SERVICE_URL = `${BASE_URL}:3003`;

// Simple test helper
const test = async (name, testFn) => {
  try {
    console.log(`🧪 Running: ${name}`);
    await testFn();
    console.log(`✅ PASSED: ${name}`);
  } catch (error) {
    console.log(`❌ FAILED: ${name} - ${error.message}`);
    process.exit(1);
  }
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  console.log('🚀 Starting Integration Tests...\n');

  // Wait for services to be ready
  console.log('⏳ Waiting for services to be ready...');
  await delay(10000);

  // Test 1: Health Checks
  await test('Game Service Health Check', async () => {
    const response = await axios.get(`${GAME_SERVICE_URL}/health`);
    if (response.status !== 200) throw new Error('Health check failed');
    if (response.data.service !== 'game-service') throw new Error('Wrong service response');
  });

  await test('Order Service Health Check', async () => {
    const response = await axios.get(`${ORDER_SERVICE_URL}/health`);
    if (response.status !== 200) throw new Error('Health check failed');
    if (response.data.service !== 'order-service') throw new Error('Wrong service response');
  });

  await test('Analytics Service Health Check', async () => {
    const response = await axios.get(`${ANALYTICS_SERVICE_URL}/health`);
    if (response.status !== 200) throw new Error('Health check failed');
    if (response.data.service !== 'analytics-service') throw new Error('Wrong service response');
  });

  // Test 2: Game Service CRUD
  let createdGameId;
  await test('Create Game', async () => {
    const gameData = {
      name: 'Test Game',
      category: 'Action',
      release_date: '2024-01-01',
      price: 29.99
    };
    const response = await axios.post(`${GAME_SERVICE_URL}/games`, gameData);
    if (response.status !== 201) throw new Error('Failed to create game');
    createdGameId = response.data.id;
    if (!createdGameId) throw new Error('No game ID returned');
  });

  await test('Get All Games', async () => {
    const response = await axios.get(`${GAME_SERVICE_URL}/games`);
    if (response.status !== 200) throw new Error('Failed to get games');
    if (!Array.isArray(response.data)) throw new Error('Response is not an array');
    if (response.data.length === 0) throw new Error('No games returned');
  });

  await test('Get Game by ID', async () => {
    const response = await axios.get(`${GAME_SERVICE_URL}/games/${createdGameId}`);
    if (response.status !== 200) throw new Error('Failed to get game');
    if (response.data.name !== 'Test Game') throw new Error('Wrong game data');
  });

  // Test 3: Order Service
  let createdOrderId;
  await test('Create Order', async () => {
    const orderData = {
      customer_email: 'test@example.com',
      items: [
        { game_id: createdGameId, quantity: 1, price: 29.99 }
      ],
      total_price: 29.99
    };
    const response = await axios.post(`${ORDER_SERVICE_URL}/orders`, orderData);
    if (response.status !== 201) throw new Error('Failed to create order');
    createdOrderId = response.data.id;
    if (!createdOrderId) throw new Error('No order ID returned');
  });

  await test('Get All Orders', async () => {
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders`);
    if (response.status !== 200) throw new Error('Failed to get orders');
    if (!Array.isArray(response.data)) throw new Error('Response is not an array');
  });

  await test('Get Order Statistics', async () => {
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders/stats/summary`);
    if (response.status !== 200) throw new Error('Failed to get order stats');
    if (typeof response.data.total_orders === 'undefined') throw new Error('Missing stats data');
  });

  // Test 4: Analytics Service
  await test('Track Page View', async () => {
    const analyticsData = {
      page_url: '/test-page',
      session_id: 'test-session-123',
      user_agent: 'test-agent',
      referrer: '/home'
    };
    const response = await axios.post(`${ANALYTICS_SERVICE_URL}/analytics/pageview`, analyticsData);
    if (response.status !== 200) throw new Error('Failed to track page view');
    if (!response.data.success) throw new
