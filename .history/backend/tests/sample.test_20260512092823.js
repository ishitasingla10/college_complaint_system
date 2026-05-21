const request = require('supertest');
const app = require('../server');

// Use random email to avoid duplicate registration
const randomEmail = `testuser_${Date.now()}@example.com`;
const testPassword = 'TestPass123!';
let jwtToken = '';
let complaintId = null;

describe('Backend API Integration', () => {
  test('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: randomEmail,
        password: testPassword,
        department: 'CSE',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/Registration successful/);
  });

  test('should login and return a JWT token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: randomEmail,
        password: testPassword,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    jwtToken = res.body.token;
  });

  test('should not allow access to complaints without token', async () => {
    const res = await request(app).get('/api/complaints');

    expect(res.statusCode).toBe(401);
  });

  test('should allow access to complaints with token', async () => {
    const res = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${jwtToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('should submit a complaint', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${jwtToken}`)
      .field('category', 'Test Category')
      .field('description', 'This is a test complaint.');

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/Complaint submitted successfully/);

    // Save complaint ID if returned by API
    if (res.body.complaint) {
      complaintId = res.body.complaint._id;
    }
  });

  test('should submit feedback', async () => {
    const res = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${jwtToken}`)
      .send({
        teacherName: 'Test Teacher',
        courseName: 'Test Course',
        rating: 5,
        comments: 'Great!',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/Feedback submitted successfully/);
  });
});