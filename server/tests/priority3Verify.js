/**
 * Priority 3 Verification Suite for ReBook Backend
 * Covers:
 *  1. Book, Request, and User database index verification (no duplicates, unique intact)
 *  2. Admin API pagination (users, books, requests), defaults, bounds (max 100), 400 validation, filters preserved
 *  3. getMyListings aggregation optimization (0 Request.aggregate calls when empty, accurate stats when non-empty)
 *  4. Persistent DB config validation, credential sanitization, D: drive MongoMemoryServer temp storage & cleanup,
 *     duplicate connectDB guard, unreachable URI failure handling, and clean disconnectDB shutdown.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'rebook_test_secret_2026';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const {
  connectDB,
  disconnectDB,
  resolveMemoryBaseDir,
  sanitizeDbText,
} = require('../config/db');
const { app } = require('../server');
const { seedDatabase } = require('../utils/seedData');
const User = require('../models/User');
const Book = require('../models/Book');
const Request = require('../models/Request');

let httpServer;
let baseUrl;

const request = async (endpoint, options = {}) => {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
};

const hasIndexKeyPattern = (indexes, targetKey) => {
  const targetJson = JSON.stringify(targetKey);
  return indexes.some((idx) => JSON.stringify(idx.key) === targetJson);
};

const runPriority3Tests = async () => {
  const savedUseMemory = process.env.USE_MEMORY_DB;
  const savedMongoUri = process.env.MONGO_URI;
  const savedTimeout = process.env.MONGO_CONNECT_TIMEOUT_MS;

  try {
    // -------------------------------------------------------------------------
    // PART A: Database Config Validation, Credential Masking & Failure Handling
    // -------------------------------------------------------------------------
    const masked = sanitizeDbText(
      'Failed connecting to mongodb+srv://demoUser:SuperSecret99@cluster0.example.net/rebook'
    );
    assert.ok(!masked.includes('demoUser') && !masked.includes('SuperSecret99'));
    assert.ok(masked.includes('mongodb+srv://***:***@cluster0.example.net/rebook'));

    process.env.USE_MEMORY_DB = 'false';
    delete process.env.MONGO_URI;
    await assert.rejects(
      () => connectDB(),
      /MONGO_URI environment variable is required/
    );

    process.env.USE_MEMORY_DB = 'false';
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27099/rebook_unreachable_test';
    process.env.MONGO_CONNECT_TIMEOUT_MS = '500';
    await assert.rejects(() => connectDB());
    assert.strictEqual(mongoose.connection.readyState, 0);
    console.log('[PASS] Persistent DB config validation, credential sanitization, and failure handling');

    // -------------------------------------------------------------------------
    // PART B: D: Drive MongoMemoryServer Storage + Duplicate connectDB Guard
    // -------------------------------------------------------------------------
    delete process.env.MONGO_CONNECT_TIMEOUT_MS;
    process.env.USE_MEMORY_DB = 'true';

    const conn1 = await connectDB();
    const conn2 = await connectDB();
    assert.strictEqual(conn1.connection.readyState, 1);
    assert.strictEqual(conn2.connection.readyState, 1);

    const expectedBaseDir = resolveMemoryBaseDir();
    if (fs.existsSync('D:\\')) {
      assert.strictEqual(expectedBaseDir, 'D:\\ReBookTemp\\MongoMemoryServer');
      const entries = fs.readdirSync(expectedBaseDir);
      assert.ok(entries.some((name) => name.startsWith(`run-${process.pid}-`)));
    }
    console.log('[PASS] MongoMemoryServer D: drive temp folder created & duplicate connectDB guarded');

    await User.syncIndexes();
    await Book.syncIndexes();
    await Request.syncIndexes();

    const userIndexes = await User.collection.indexes();
    const bookIndexes = await Book.collection.indexes();
    const requestIndexes = await Request.collection.indexes();

    // User indexes
    const emailIdx = userIndexes.find((i) => JSON.stringify(i.key) === '{"email":1}');
    const studentIdIdx = userIndexes.find((i) => JSON.stringify(i.key) === '{"studentId":1}');
    assert.ok(emailIdx && emailIdx.unique === true);
    assert.ok(studentIdIdx && studentIdIdx.unique === true);
    assert.ok(hasIndexKeyPattern(userIndexes, { isActive: 1 }));

    // Book indexes
    assert.ok(hasIndexKeyPattern(bookIndexes, { status: 1, createdAt: -1 }));
    assert.ok(hasIndexKeyPattern(bookIndexes, { status: 1, category: 1, price: 1 }));
    assert.ok(hasIndexKeyPattern(bookIndexes, { title: 1 }));
    assert.ok(hasIndexKeyPattern(bookIndexes, { category: 1 }));
    assert.ok(hasIndexKeyPattern(bookIndexes, { ownerId: 1 }));
    assert.strictEqual(hasIndexKeyPattern(bookIndexes, { status: 1 }), false);

    // Request indexes
    assert.ok(hasIndexKeyPattern(requestIndexes, { ownerId: 1, createdAt: -1 }));
    assert.ok(hasIndexKeyPattern(requestIndexes, { requesterId: 1, createdAt: -1 }));
    assert.ok(
      hasIndexKeyPattern(requestIndexes, {
        bookId: 1,
        requesterId: 1,
        requestType: 1,
        status: 1,
      })
    );
    assert.ok(hasIndexKeyPattern(requestIndexes, { status: 1 }));
    assert.strictEqual(hasIndexKeyPattern(requestIndexes, { bookId: 1 }), false);
    assert.strictEqual(hasIndexKeyPattern(requestIndexes, { requesterId: 1 }), false);
    assert.strictEqual(hasIndexKeyPattern(requestIndexes, { ownerId: 1 }), false);
    console.log('[PASS] Database indexes verified with no duplicate standalone indexes');

    // Seed demo data & start HTTP test server
    await seedDatabase({ reset: true });

    await new Promise((resolve) => {
      httpServer = app.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@rebook.edu', password: 'Admin@123' }),
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const aaravLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aarav@rebook.edu', password: 'Student@123' }),
    });
    assert.strictEqual(aaravLogin.status, 200);
    const aaravToken = aaravLogin.data.token;

    // -------------------------------------------------------------------------
    // PART C: Admin API Pagination Tests
    // -------------------------------------------------------------------------
    const defaultBooks = await request('/admin/books', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(defaultBooks.status, 200);
    assert.ok(Array.isArray(defaultBooks.data.books));
    assert.strictEqual(defaultBooks.data.pagination.currentPage, 1);
    assert.strictEqual(defaultBooks.data.pagination.pageSize, 10);
    assert.ok(defaultBooks.data.pagination.totalRecords >= 10);
    assert.strictEqual(defaultBooks.data.books.length, 10);

    const pagedBooks = await request('/admin/books?page=2&limit=5', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(pagedBooks.status, 200);
    assert.strictEqual(pagedBooks.data.pagination.currentPage, 2);
    assert.strictEqual(pagedBooks.data.pagination.pageSize, 5);
    assert.ok(pagedBooks.data.books.length <= 5 && pagedBooks.data.books.length >= 1);

    const filteredBooks = await request('/admin/books?category=Computer+Science&status=Available&page=1&limit=100', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(filteredBooks.status, 200);
    assert.strictEqual(filteredBooks.data.pagination.pageSize, 100);
    assert.ok(
      filteredBooks.data.books.every(
        (b) => b.category === 'Computer Science' && b.status === 'Available'
      )
    );

    const defaultUsers = await request('/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(defaultUsers.status, 200);
    assert.strictEqual(defaultUsers.data.pagination.currentPage, 1);
    assert.strictEqual(defaultUsers.data.pagination.pageSize, 10);

    const defaultReqs = await request('/admin/requests', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(defaultReqs.status, 200);
    assert.strictEqual(defaultReqs.data.pagination.currentPage, 1);
    assert.strictEqual(defaultReqs.data.pagination.pageSize, 10);

    for (const invalidQuery of [
      '?page=0',
      '?page=-1',
      '?page=abc',
      '?page=1.5',
      '?limit=0',
      '?limit=-5',
      '?limit=101',
      '?limit=xyz',
    ]) {
      const badBooks = await request(`/admin/books${invalidQuery}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(badBooks.status, 400, `Expected 400 for /admin/books${invalidQuery}`);

      const badUsers = await request(`/admin/users${invalidQuery}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(badUsers.status, 400, `Expected 400 for /admin/users${invalidQuery}`);

      const badReqs = await request(`/admin/requests${invalidQuery}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(badReqs.status, 400, `Expected 400 for /admin/requests${invalidQuery}`);
    }
    console.log('[PASS] Admin pagination (defaults, page/limit, max 100, filters, 400 errors) verified');

    // -------------------------------------------------------------------------
    // PART D: getMyListings Aggregation Short-Circuit & Stats Tests
    // -------------------------------------------------------------------------
    const emptyUserReg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Empty Listings Student',
        college: 'ReBook Engineering College',
        email: 'emptylist@rebook.edu',
        studentId: 'STU-EMPTY-001',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    assert.strictEqual(emptyUserReg.status, 201);
    const emptyToken = emptyUserReg.data.token;

    const originalAggregate = Request.aggregate;
    let aggregateCalls = 0;
    Request.aggregate = function wrappedAggregate(...args) {
      aggregateCalls += 1;
      return originalAggregate.apply(this, args);
    };

    try {
      const emptyListings = await request('/users/my-listings', {
        headers: { Authorization: `Bearer ${emptyToken}` },
      });
      assert.strictEqual(emptyListings.status, 200);
      assert.deepStrictEqual(emptyListings.data, { success: true, books: [] });
      assert.strictEqual(aggregateCalls, 0);

      const aaravListings = await request('/users/my-listings', {
        headers: { Authorization: `Bearer ${aaravToken}` },
      });
      assert.strictEqual(aaravListings.status, 200);
      assert.ok(aaravListings.data.books.length > 0);
      assert.strictEqual(aggregateCalls, 1);

      const firstWithStats = aaravListings.data.books[0];
      assert.strictEqual(typeof firstWithStats.requestStats.total, 'number');
      assert.strictEqual(typeof firstWithStats.requestStats.pending, 'number');
      assert.strictEqual(typeof firstWithStats.requestStats.purchase, 'number');
      assert.strictEqual(typeof firstWithStats.requestStats.exchange, 'number');
    } finally {
      Request.aggregate = originalAggregate;
    }
    console.log('[PASS] getMyListings skips Request.aggregate when empty and returns full stats when non-empty');

    // -------------------------------------------------------------------------
    // PART E: Clean Shutdown & Temp Directory Removal Verification
    // -------------------------------------------------------------------------
    await new Promise((resolve) => httpServer.close(resolve));
    httpServer = null;
    await disconnectDB();
    assert.strictEqual(mongoose.connection.readyState, 0);
    if (expectedBaseDir && fs.existsSync(expectedBaseDir)) {
      const remainingOwn = fs
        .readdirSync(expectedBaseDir)
        .filter((name) => name.startsWith(`run-${process.pid}-`));
      assert.strictEqual(remainingOwn.length, 0);
    }
    console.log('[PASS] Clean disconnectDB closes mongoose connection and cleans temp storage');

    console.log('\nALL PRIORITY 3 TESTS PASSED!');
  } finally {
    if (savedUseMemory === undefined) delete process.env.USE_MEMORY_DB;
    else process.env.USE_MEMORY_DB = savedUseMemory;

    if (savedMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = savedMongoUri;

    if (savedTimeout === undefined) delete process.env.MONGO_CONNECT_TIMEOUT_MS;
    else process.env.MONGO_CONNECT_TIMEOUT_MS = savedTimeout;

    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDB();
  }
};

runPriority3Tests().catch((err) => {
  console.error('Priority 3 test suite failed:', err);
  process.exit(1);
});
