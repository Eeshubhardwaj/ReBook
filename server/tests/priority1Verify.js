/**
 * Priority 1 Verification Suite for ReBook Backend
 * Tests:
 *  - Non-string email & other non-string fields (NoSQL operator injection defense)
 *  - Whitespace-only required values
 *  - Fake PNG files containing HTML or text + verification that invalid file is deleted
 *  - Valid JPEG, PNG, and WEBP magic-byte uploads
 *  - Oversized (> 2 MB) image upload rejection (HTTP 400)
 *  - Wrong Multer field name handling (HTTP 400 instead of 500)
 *  - Login and registration rate limiting (HTTP 429) while unrelated routes remain accessible
 *  - Existing valid registration, login, and book creation
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'rebook_test_secret_2026';
process.env.AUTH_LOGIN_RATE_LIMIT = '4';
process.env.AUTH_REGISTER_RATE_LIMIT = '4';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { buildMemoryServerConfig } = require('../config/db');
const { app } = require('../server');
const { seedDatabase } = require('../utils/seedData');

let mongoServer;
let memoryRunDir;
let httpServer;
let baseUrl;
const uploadBooksDir = path.join(__dirname, '..', 'uploads', 'books');

const request = async (endpoint, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
  });
  const data = await res.json();
  return { status: res.status, data, headers: res.headers };
};

const runPriority1Tests = async () => {
  const createdBookIds = [];
  let token = '';

  try {
    const localUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rebook_test_p1';
    try {
      await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2000 });
    } catch {
      const { options, runDir } = buildMemoryServerConfig();
      memoryRunDir = runDir;
      mongoServer = await MongoMemoryServer.create(options);
      await mongoose.connect(mongoServer.getUri());
    }

    await seedDatabase({ reset: true });

    await new Promise((resolve) => {
      httpServer = app.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    // 1. Valid registration & login still work
    const reg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Priority Tester',
        college: 'NIT Test',
        email: 'p1tester@rebook.edu',
        studentId: 'MCA-P1-001',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    assert.strictEqual(reg.status, 201);
    token = reg.data.token;

    const login = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'p1tester@rebook.edu', password: 'Password@123' }),
    });
    assert.strictEqual(login.status, 200);

    // 2. Non-string email & other non-string fields return HTTP 400 (not 500)
    const nonStringLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: { $gt: '' }, password: 'Password@123' }),
    });
    assert.strictEqual(nonStringLogin.status, 400);

    const nonStringPass = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'p1tester@rebook.edu', password: ['array'] }),
    });
    assert.strictEqual(nonStringPass.status, 400);

    const nonStringReg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: { $ne: null },
        college: 'College',
        email: 'x@rebook.edu',
        studentId: 'ID1',
        password: 'Password@123',
      }),
    });
    assert.strictEqual(nonStringReg.status, 400);

    const nonStringProfile = await request('/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: ['bad'], college: 'NIT', studentId: 'MCA-P1-001' }),
    });
    assert.strictEqual(nonStringProfile.status, 400);

    const nonStringBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: { $gt: '' },
        author: 'Author',
        subject: 'CS',
        category: 'Programming',
        condition: 'Good',
        price: 100,
        listingType: 'Sell',
      }),
    });
    assert.strictEqual(nonStringBook.status, 400);

    const nonStringReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        bookId: { $ne: null },
        requestType: 'Purchase',
        message: 'Hi',
      }),
    });
    assert.strictEqual(nonStringReq.status, 400);

    // 3. Whitespace-only values return HTTP 400
    const wsProfile = await request('/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: '   ', college: 'NIT', studentId: 'MCA-P1-001' }),
    });
    assert.strictEqual(wsProfile.status, 400);

    const wsBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: '   ',
        author: 'Author',
        subject: 'CS',
        category: 'Programming',
        condition: 'Good',
        price: 100,
        listingType: 'Sell',
      }),
    });
    assert.strictEqual(wsBook.status, 400);

    // 4. Fake PNG file containing HTML/text rejected with 400 & file deleted from disk
    const filesBeforeFake = new Set(fs.readdirSync(uploadBooksDir));
    const fakePngForm = new FormData();
    fakePngForm.append('title', 'Fake PNG Book');
    fakePngForm.append('author', 'Author');
    fakePngForm.append('subject', 'CS');
    fakePngForm.append('category', 'Programming');
    fakePngForm.append('condition', 'Good');
    fakePngForm.append('price', '200');
    fakePngForm.append('listingType', 'Sell');
    fakePngForm.append(
      'image',
      new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }),
      'fake.png'
    );

    const fakePngRes = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fakePngForm,
    });
    assert.strictEqual(fakePngRes.status, 400);
    await new Promise((r) => setTimeout(r, 100));
    const filesAfterFake = fs.readdirSync(uploadBooksDir);
    const leakedFiles = filesAfterFake.filter((f) => !filesBeforeFake.has(f));
    assert.strictEqual(leakedFiles.length, 0, 'Fake uploaded file must be deleted from disk');

    // 5. Valid JPEG, PNG, and WEBP uploads succeed (HTTP 201)
    const signatures = [
      {
        name: 'valid.jpg',
        mime: 'image/jpeg',
        bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]),
      },
      {
        name: 'valid.png',
        mime: 'image/png',
        bytes: Buffer.from(
          '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
          'hex'
        ),
      },
      {
        name: 'valid.webp',
        mime: 'image/webp',
        bytes: Buffer.concat([
          Buffer.from('RIFF', 'ascii'),
          Buffer.from([0x18, 0x00, 0x00, 0x00]),
          Buffer.from('WEBP', 'ascii'),
          Buffer.from('VP8 ', 'ascii'),
        ]),
      },
    ];

    for (const sig of signatures) {
      const f = new FormData();
      f.append('title', `Valid ${sig.name}`);
      f.append('author', 'Tester');
      f.append('subject', 'Web Dev');
      f.append('category', 'Programming');
      f.append('condition', 'Like New');
      f.append('price', '300');
      f.append('listingType', 'Sell');
      f.append('image', new Blob([sig.bytes], { type: sig.mime }), sig.name);

      const res = await request('/books', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: f,
      });
      assert.strictEqual(res.status, 201, `Expected 201 for ${sig.name}, got ${res.status}`);
      createdBookIds.push(res.data.book._id);
    }

    // 6. Oversized (> 2 MB) upload rejected with HTTP 400
    const bigBuffer = Buffer.alloc(2 * 1024 * 1024 + 1024, 0xff);
    bigBuffer[0] = 0xff;
    bigBuffer[1] = 0xd8;
    bigBuffer[2] = 0xff;
    const bigForm = new FormData();
    bigForm.append('title', 'Big Image Book');
    bigForm.append('author', 'Tester');
    bigForm.append('subject', 'CS');
    bigForm.append('category', 'Programming');
    bigForm.append('condition', 'Good');
    bigForm.append('price', '100');
    bigForm.append('listingType', 'Sell');
    bigForm.append('image', new Blob([bigBuffer], { type: 'image/jpeg' }), 'oversized.jpg');

    const bigRes = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: bigForm,
    });
    assert.strictEqual(bigRes.status, 400);
    assert.ok(bigRes.data.message.includes('2 MB'));

    // 7. Wrong Multer field name rejected with HTTP 400 (not 500)
    const wrongFieldForm = new FormData();
    wrongFieldForm.append('title', 'Wrong Field Book');
    wrongFieldForm.append('cover', new Blob([signatures[1].bytes], { type: 'image/png' }), 'c.png');
    const wrongFieldRes = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: wrongFieldForm,
    });
    assert.strictEqual(wrongFieldRes.status, 400);
    assert.ok(wrongFieldRes.data.message.includes('Unexpected file field'));

    // Clean up created test books & their uploaded images
    for (const id of createdBookIds) {
      await request(`/books/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }

    // 8. Login and registration rate limiting (limit = 4 in this test env)
    // Register limit: 1 valid + 1 non-string (2 hits so far); 2 more hits allowed, 5th returns 429
    await request('/auth/register', { method: 'POST', body: JSON.stringify({}) });
    await request('/auth/register', { method: 'POST', body: JSON.stringify({}) });
    const regRateLimited = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    assert.strictEqual(regRateLimited.status, 429);

    // Login limit: 1 valid + 2 non-string (3 hits so far); 1 more hit allowed, 5th returns 429
    await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'p1tester@rebook.edu', password: 'wrong' }),
    });
    const loginRateLimited = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'p1tester@rebook.edu', password: 'wrong' }),
    });
    assert.strictEqual(loginRateLimited.status, 429);

    // Unrelated route (/books) still works normally even when auth is rate-limited
    const booksStillOk = await request('/books');
    assert.strictEqual(booksStillOk.status, 200);

    console.log('ALL_PRIORITY_1_TESTS_PASSED');
  } finally {
    if (httpServer) await new Promise((r) => httpServer.close(r));
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    if (memoryRunDir) fs.rmSync(memoryRunDir, { recursive: true, force: true });
  }
};

runPriority1Tests().catch((err) => {
  console.error('Priority 1 test failed:', err);
  process.exit(1);
});
