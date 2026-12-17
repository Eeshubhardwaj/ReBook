/**
 * Priority 2 Verification Suite for ReBook Backend
 * Covers all 14 Priority 2 requirements:
 *  1. Active user books remain visible
 *  2. Disabled user books are hidden from public listings & details (retained in admin API)
 *  3. Disabled owners cannot receive purchase requests
 *  4. Disabled owners cannot receive exchange requests
 *  5. Inactive requesters cannot create requests
 *  6. Two concurrent acceptance attempts cannot both succeed for the same book (409 on loser)
 *  7. Competing pending requests are handled consistently (rejected upon completion)
 *  8. Removed books cannot be restored through request completion (409)
 *  9. Whitespace-only book titles are rejected (400)
 * 10. Changing Exchange to Sell without a valid positive price is rejected (400)
 * 11. Invalid listing types, status transitions, and conflicting updates are rejected (400/409)
 * 12. Pending requests can be deleted only by authorized requester (403 for others, 200 for owner)
 * 13. Accepted, Rejected, and Completed requests cannot be deleted (409)
 * 14. Existing valid purchase and exchange workflows still work
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'rebook_test_secret_2026';

const assert = require('assert');
const fs = require('fs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { buildMemoryServerConfig } = require('../config/db');
const { app } = require('../server');
const { seedDatabase } = require('../utils/seedData');
const Book = require('../models/Book');
const Request = require('../models/Request');

let mongoServer;
let memoryRunDir;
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

const runPriority2Tests = async () => {
  try {
    const localUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rebook_test_p2';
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

    const loginUser = async (email, password) => {
      const res = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      assert.strictEqual(res.status, 200);
      return res.data;
    };

    const aarav = await loginUser('aarav@rebook.edu', 'Student@123');
    const priya = await loginUser('priya@rebook.edu', 'Student@123');
    const rohan = await loginUser('rohan@rebook.edu', 'Student@123');
    const admin = await loginUser('admin@rebook.edu', 'Admin@123');

    // 1. Active user books remain visible
    const initialList = await request('/books?search=Operating%20System%20Concepts');
    assert.strictEqual(initialList.status, 200);
    assert.strictEqual(initialList.data.books.length, 1);
    const rohanBookId = initialList.data.books[0]._id;

    // 2. Disable Rohan -> Rohan's book hidden from public /books and /books/:id, visible in /admin/books
    const disableRohan = await request(`/admin/users/${rohan.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(disableRohan.status, 200);

    const hiddenList = await request('/books?search=Operating%20System%20Concepts');
    assert.strictEqual(hiddenList.status, 200);
    assert.strictEqual(hiddenList.data.books.length, 0);

    const hiddenDetail = await request(`/books/${rohanBookId}`);
    assert.strictEqual(hiddenDetail.status, 404);

    const adminBooks = await request('/admin/books?search=Operating%20System%20Concepts', {
      headers: { Authorization: `Bearer ${admin.token}` },
    });
    assert.strictEqual(adminBooks.status, 200);
    assert.strictEqual(adminBooks.data.books.length, 1);
    assert.strictEqual(adminBooks.data.books[0].ownerId.isActive, false);

    // 3 & 4. Disabled owner cannot receive Purchase or Exchange requests
    // Create a Both book owned by Rohan first via DB or test on a Both book after re-enable
    const enableRohan = await request(`/admin/users/${rohan.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ isActive: true }),
    });
    assert.strictEqual(enableRohan.status, 200);

    const rohanBothBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${rohan.token}` },
      body: JSON.stringify({
        title: 'Distributed Systems',
        author: 'Tanenbaum',
        subject: 'Distributed Computing',
        category: 'Computer Science',
        condition: 'Good',
        price: 400,
        listingType: 'Both',
        exchangePreference: 'Cloud Computing book',
      }),
    });
    assert.strictEqual(rohanBothBook.status, 201);
    const rohanBothId = rohanBothBook.data.book._id;

    await request(`/admin/users/${rohan.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ isActive: false }),
    });

    const purchaseToDisabled = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: rohanBothId,
        requestType: 'Purchase',
        message: 'Can I buy this?',
      }),
    });
    assert.strictEqual(purchaseToDisabled.status, 403);

    const exchangeToDisabled = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: rohanBothId,
        requestType: 'Exchange',
        offeredBookTitle: 'Cloud Computing',
      }),
    });
    assert.strictEqual(exchangeToDisabled.status, 403);

    // 5. Inactive requester cannot create requests (blocked by protect / createRequest)
    const aaravBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({
        title: 'Concurrency Test Book',
        author: 'Author A',
        subject: 'Systems',
        category: 'Computer Science',
        condition: 'Like New',
        price: 350,
        listingType: 'Both',
        exchangePreference: 'Any Algo book',
      }),
    });
    assert.strictEqual(aaravBook.status, 201);
    const concBookId = aaravBook.data.book._id;

    const inactiveReqTry = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${rohan.token}` },
      body: JSON.stringify({
        bookId: concBookId,
        requestType: 'Purchase',
        message: 'Inactive user trying to request',
      }),
    });
    assert.strictEqual(inactiveReqTry.status, 403);

    // Re-enable Rohan for concurrency & workflow tests
    await request(`/admin/users/${rohan.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ isActive: true }),
    });

    // 6 & 7. Two concurrent acceptance attempts cannot both succeed; competing pending rejected on complete
    const priyaReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: concBookId,
        requestType: 'Purchase',
        message: 'Priya wants this book',
      }),
    });
    assert.strictEqual(priyaReq.status, 201);

    const rohanReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${rohan.token}` },
      body: JSON.stringify({
        bookId: concBookId,
        requestType: 'Exchange',
        offeredBookTitle: 'Algorithms Unlocked',
        message: 'Rohan wants to exchange',
      }),
    });
    assert.strictEqual(rohanReq.status, 201);

    const [acc1, acc2] = await Promise.all([
      request(`/requests/${priyaReq.data.request._id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${aarav.token}` },
        body: JSON.stringify({ status: 'Accepted' }),
      }),
      request(`/requests/${rohanReq.data.request._id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${aarav.token}` },
        body: JSON.stringify({ status: 'Accepted' }),
      }),
    ]);

    const statuses = [acc1.status, acc2.status].sort((a, b) => a - b);
    assert.deepStrictEqual(statuses, [200, 409]);

    const acceptedId = acc1.status === 200 ? priyaReq.data.request._id : rohanReq.data.request._id;
    const competingId =
      acc1.status === 200 ? rohanReq.data.request._id : priyaReq.data.request._id;

    // Complete the accepted request -> competing pending request becomes Rejected
    const completeRes = await request(`/requests/${acceptedId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Completed' }),
    });
    assert.strictEqual(completeRes.status, 200);
    assert.strictEqual(completeRes.data.request.bookId.status, 'Completed');

    const competingDoc = await Request.findById(competingId);
    assert.strictEqual(competingDoc.status, 'Rejected');

    // 8. Removed books cannot be restored through request completion (409)
    const bookToRemove = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({
        title: 'Removed Book Safety Test',
        author: 'Author R',
        subject: 'OS',
        category: 'Operating Systems',
        condition: 'Good',
        price: 250,
        listingType: 'Sell',
      }),
    });
    const remBookId = bookToRemove.data.book._id;

    const remReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: remBookId,
        requestType: 'Purchase',
        message: 'Interested before admin removal',
      }),
    });
    assert.strictEqual(remReq.status, 201);
    const remReqId = remReq.data.request._id;

    // Accept request first (Book -> Reserved)
    const remAccept = await request(`/requests/${remReqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });
    assert.strictEqual(remAccept.status, 200);

    // Simulate admin removing the book (or book already Removed) while participant tries completing
    await Book.findByIdAndUpdate(remBookId, { status: 'Removed' });
    const tryCompleteRemoved = await request(`/requests/${remReqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Completed' }),
    });
    assert.strictEqual(tryCompleteRemoved.status, 409);

    const bookAfterTry = await Book.findById(remBookId);
    assert.strictEqual(bookAfterTry.status, 'Removed');

    // 9, 10, 11. Book update validation: whitespace title, Exchange -> Sell without price, invalid type/status, conflict with pending request
    const exBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({
        title: 'Exchange Validation Book',
        author: 'Author E',
        subject: 'Java',
        category: 'Programming',
        condition: 'Good',
        price: 0,
        listingType: 'Exchange',
        exchangePreference: 'Python book',
      }),
    });
    assert.strictEqual(exBook.status, 201);
    const exBookId = exBook.data.book._id;

    const wsTitleUpdate = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.strictEqual(wsTitleUpdate.status, 400);

    const exToSellNoPrice = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ listingType: 'Sell' }),
    });
    assert.strictEqual(exToSellNoPrice.status, 400);

    const exToSellZeroPrice = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ listingType: 'Sell', price: 0 }),
    });
    assert.strictEqual(exToSellZeroPrice.status, 400);

    const invalidType = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ listingType: 'Rent' }),
    });
    assert.strictEqual(invalidType.status, 400);

    const invalidStatus = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Removed' }),
    });
    assert.strictEqual(invalidStatus.status, 400);

    // Reopen completed book rejected with 409
    const reopenCompleted = await request(`/books/${concBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Available' }),
    });
    assert.strictEqual(reopenCompleted.status, 409);

    // Send a pending Exchange request on exBook, then try switching listingType to Sell -> 409 conflict
    const pendingExReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: exBookId,
        requestType: 'Exchange',
        offeredBookTitle: 'Fluent Python',
      }),
    });
    assert.strictEqual(pendingExReq.status, 201);
    const pendingExReqId = pendingExReq.data.request._id;

    const conflictTypeSwitch = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ listingType: 'Sell', price: 320 }),
    });
    assert.strictEqual(conflictTypeSwitch.status, 409);

    // 12. Pending request deletion: unauthorized user gets 403, requester gets 200
    const unauthDelete = await request(`/requests/${pendingExReqId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${aarav.token}` },
    });
    assert.strictEqual(unauthDelete.status, 403);

    const authDeletePending = await request(`/requests/${pendingExReqId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${priya.token}` },
    });
    assert.strictEqual(authDeletePending.status, 200);

    // Now Exchange -> Sell with valid positive price succeeds (200)
    const validExToSell = await request(`/books/${exBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ listingType: 'Sell', price: 320 }),
    });
    assert.strictEqual(validExToSell.status, 200);
    assert.strictEqual(validExToSell.data.book.price, 320);

    // 13. Accepted, Rejected, and Completed requests cannot be deleted (409)
    // Test Completed & Rejected from earlier concurrency test
    const delCompleted = await request(`/requests/${acceptedId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${acceptedId === priyaReq.data.request._id ? priya.token : rohan.token}` },
    });
    assert.strictEqual(delCompleted.status, 409);

    const delRejected = await request(`/requests/${competingId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${competingId === priyaReq.data.request._id ? priya.token : rohan.token}` },
    });
    assert.strictEqual(delRejected.status, 409);

    // Test Accepted request cannot be deleted (409), must be Cancelled instead
    const p2Req = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({
        bookId: exBookId,
        requestType: 'Purchase',
        message: 'Buying after price added',
      }),
    });
    assert.strictEqual(p2Req.status, 201);
    const p2ReqId = p2Req.data.request._id;

    await request(`/requests/${p2ReqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aarav.token}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });

    const delAccepted = await request(`/requests/${p2ReqId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${priya.token}` },
    });
    assert.strictEqual(delAccepted.status, 409);

    // 14. Cancelling Accepted request preserves history as Cancelled and frees book back to Available
    const cancelAccepted = await request(`/requests/${p2ReqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${priya.token}` },
      body: JSON.stringify({ status: 'Cancelled' }),
    });
    assert.strictEqual(cancelAccepted.status, 200);
    assert.strictEqual(cancelAccepted.data.request.status, 'Cancelled');
    assert.strictEqual(cancelAccepted.data.request.bookId.status, 'Available');

    console.log('ALL_PRIORITY_2_TESTS_PASSED');
  } finally {
    if (httpServer) await new Promise((r) => httpServer.close(r));
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    if (memoryRunDir) fs.rmSync(memoryRunDir, { recursive: true, force: true });
  }
};

runPriority2Tests().catch((err) => {
  console.error('Priority 2 test failed:', err);
  process.exit(1);
});
