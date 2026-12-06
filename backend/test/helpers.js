process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-'.repeat(4);
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:1/unused';
process.env.NODE_ENV = 'test';
delete process.env.GEMINI_API_KEY;
delete process.env.GROQ_API_KEY;
delete process.env.OPENROUTER_API_KEY;

const jwt = require('jsonwebtoken');
const app = require('../app');

const start = () =>
  new Promise((resolve) => {
    const server = app.listen(0, () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });

const token = (id = '64b000000000000000000001') =>
  jwt.sign({ id, email: 'a@b.co' }, process.env.JWT_SECRET, { expiresIn: '1h' });

module.exports = { start, token };
