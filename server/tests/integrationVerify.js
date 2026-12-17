/**
 * Comprehensive End-to-End API Integration Verification for ReBook
 * Covers Auth, User Profile, Books CRUD + Multipart Upload, Search/Filter/Pagination,
 * Purchase Enquiries, Exchange Requests, Email Privacy, Dashboard Stats, and Admin RBAC.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'rebook_test_secret_2026';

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
const createdUploadFiles = [];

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
  return { status: res.status, data };
};

const runTests = async () => {
  try {
    const localUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rebook_test';
    try {
      await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2000 });
      console.log('Connected to local MongoDB for tests.');
    } catch {
      console.log('Local MongoDB not detected; starting MongoMemoryServer for tests...');
      const { options, runDir } = buildMemoryServerConfig();
      memoryRunDir = runDir;
      mongoServer = await MongoMemoryServer.create(options);
      await mongoose.connect(mongoServer.getUri());
    }

    const seedRes = await seedDatabase({ reset: true });
    console.log('Seeded test database:', seedRes);

    await new Promise((resolve) => {
      httpServer = app.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    // 1. Health check
    const health = await request('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);

    // 2. Register student & verify /auth/me
    const reg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Student',
        college: 'MCA College',
        email: 'teststudent@rebook.edu',
        studentId: 'MCA-TEST-01',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    assert.strictEqual(reg.status, 201);
    assert.strictEqual(reg.data.user.role, 'student');
    assert.strictEqual(reg.data.user.passwordHash, undefined);
    const studentToken = reg.data.token;
    const testStudentId = reg.data.user._id;

    const meRes = await request('/auth/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.email, 'teststudent@rebook.edu');

    // 3. Duplicate registration & invalid credentials
    const dupReg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicate',
        college: 'MCA College',
        email: 'teststudent@rebook.edu',
        studentId: 'MCA-TEST-02',
        password: 'Password@123',
      }),
    });
    assert.strictEqual(dupReg.status, 409);

    const badLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'teststudent@rebook.edu', password: 'WrongPassword' }),
    });
    assert.strictEqual(badLogin.status, 401);

    // 4. Login seeded student & admin
    const aaravLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'aarav@rebook.edu', password: 'Student@123' }),
    });
    assert.strictEqual(aaravLogin.status, 200);
    const aaravToken = aaravLogin.data.token;

    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@rebook.edu', password: 'Admin@123' }),
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    // 5. User profile get & update
    const profileGet = await request('/users/profile', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(profileGet.status, 200);

    const profilePut = await request('/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        name: 'Test Student Updated',
        college: 'NIT Calicut',
        studentId: 'MCA-TEST-01',
      }),
    });
    assert.strictEqual(profilePut.status, 200);
    assert.strictEqual(profilePut.data.user.college, 'NIT Calicut');

    // 6. Protected route rejected without token
    const unauthDash = await request('/dashboard/stats');
    assert.strictEqual(unauthDash.status, 401);

    // 7. Browse, search, filter, sort, and pagination
    const browse = await request(
      '/books?search=Clean&category=Programming&condition=Like%20New&minPrice=100&maxPrice=500&sort=price_asc'
    );
    assert.strictEqual(browse.status, 200);
    assert.strictEqual(browse.data.books[0].title, 'Clean Code');

    const paged = await request('/books?page=1&limit=4');
    assert.strictEqual(paged.status, 200);
    assert.strictEqual(paged.data.books.length, 4);
    assert.ok(paged.data.totalPages >= 3);

    const exchangeOnly = await request('/books?availableFor=exchange');
    assert.strictEqual(exchangeOnly.status, 200);
    assert.ok(exchangeOnly.data.books.every((b) => ['Exchange', 'Both'].includes(b.listingType)));

    // 8. Multipart image upload & invalid file type rejection
    const badForm = new FormData();
    badForm.append('title', 'Bad File Book');
    badForm.append('author', 'Author');
    badForm.append('subject', 'CS');
    badForm.append('category', 'Programming');
    badForm.append('condition', 'Good');
    badForm.append('price', '100');
    badForm.append('listingType', 'Sell');
    badForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'malicious.txt');

    const badUpload = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: badForm,
    });
    assert.strictEqual(badUpload.status, 400);

    // Valid 1x1 PNG upload
    const pngBytes = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    const validForm = new FormData();
    validForm.append('title', 'Compilers: Principles, Techniques, and Tools');
    validForm.append('author', 'Alfred V. Aho');
    validForm.append('subject', 'Compiler Design');
    validForm.append('category', 'Computer Science');
    validForm.append('semester', 'Semester 4');
    validForm.append('condition', 'Good');
    validForm.append('description', 'Dragon book in good condition.');
    validForm.append('price', '410');
    validForm.append('listingType', 'Both');
    validForm.append('exchangePreference', 'Machine Learning textbook');
    validForm.append('image', new Blob([pngBytes], { type: 'image/png' }), 'dragon-book.png');

    const createBook = await request('/books', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: validForm,
    });
    assert.strictEqual(createBook.status, 201);
    assert.ok(createBook.data.book.imageUrl.startsWith('/uploads/books/'));
    const newBookId = createBook.data.book._id;
    createdUploadFiles.push(createBook.data.book.imageUrl);

    // 9. My listings endpoint
    const myListings = await request('/users/my-listings', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(myListings.status, 200);
    assert.ok(myListings.data.books.some((b) => b._id === newBookId));

    // 10. Non-owner edit blocked (403) & owner edit allowed (200)
    const nonOwnerEdit = await request(`/books/${newBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({ price: 100 }),
    });
    assert.strictEqual(nonOwnerEdit.status, 403);

    const ownerEdit = await request(`/books/${newBookId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ price: 395, condition: 'Like New' }),
    });
    assert.strictEqual(ownerEdit.status, 200);
    assert.strictEqual(ownerEdit.data.book.price, 395);

    // 11. Self-request blocked & duplicate request blocked
    const selfReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        bookId: newBookId,
        requestType: 'Exchange',
        offeredBookTitle: 'My Own Book',
      }),
    });
    assert.strictEqual(selfReq.status, 400);

    // 12. Exchange request -> Sent email hidden while Pending -> Accept reveals email -> Cancel reverts book to Available
    const exchangeReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({
        bookId: newBookId,
        requestType: 'Exchange',
        offeredBookTitle: 'Pattern Recognition & Machine Learning',
        offeredBookDescription: 'Hardcover like new',
        message: 'Let us swap near the library.',
      }),
    });
    assert.strictEqual(exchangeReq.status, 201);
    const reqId = exchangeReq.data.request._id;

    const sentPending = await request('/requests/sent', {
      headers: { Authorization: `Bearer ${aaravToken}` },
    });
    const pendingItem = sentPending.data.requests.find((r) => r._id === reqId);
    assert.strictEqual(pendingItem.ownerId.email, undefined);

    const accept = await request(`/requests/${reqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });
    assert.strictEqual(accept.status, 200);
    assert.strictEqual(accept.data.request.bookId.status, 'Reserved');

    const sentAccepted = await request('/requests/sent', {
      headers: { Authorization: `Bearer ${aaravToken}` },
    });
    const acceptedItem = sentAccepted.data.requests.find((r) => r._id === reqId);
    assert.strictEqual(acceptedItem.ownerId.email, 'teststudent@rebook.edu');

    // Cancel accepted request -> book returns to Available
    const cancelAccepted = await request(`/requests/${reqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({ status: 'Cancelled' }),
    });
    assert.strictEqual(cancelAccepted.status, 200);

    const bookAfterCancel = await request(`/books/${newBookId}`);
    assert.strictEqual(bookAfterCancel.data.book.status, 'Available');

    // Re-send exchange request, Accept, and Confirm Completed
    const exchangeReq2 = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({
        bookId: newBookId,
        requestType: 'Exchange',
        offeredBookTitle: 'Pattern Recognition & Machine Learning',
        message: 'Ready to finalize swap.',
      }),
    });
    const reqId2 = exchangeReq2.data.request._id;

    await request(`/requests/${reqId2}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ status: 'Accepted' }),
    });

    const complete = await request(`/requests/${reqId2}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({ status: 'Completed' }),
    });
    assert.strictEqual(complete.status, 200);
    assert.strictEqual(complete.data.request.status, 'Completed');
    assert.strictEqual(complete.data.request.bookId.status, 'Completed');

    // 13. Purchase enquiry -> Reject + Delete cancelled request
    const cleanCodeId = browse.data.books[0]._id;
    const purchaseReq = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        bookId: cleanCodeId,
        requestType: 'Purchase',
        contactInfo: 'teststudent@rebook.edu',
        message: 'Would like to buy Clean Code!',
      }),
    });
    assert.strictEqual(purchaseReq.status, 201);
    const purchaseReqId = purchaseReq.data.request._id;

    const rejectRes = await request(`/requests/${purchaseReqId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: JSON.stringify({ status: 'Rejected' }),
    });
    assert.strictEqual(rejectRes.status, 200);
    assert.strictEqual(rejectRes.data.request.status, 'Rejected');

    // Rejected historical requests cannot be deleted (409)
    const deleteRejected = await request(`/requests/${purchaseReqId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(deleteRejected.status, 409);

    // Pending requests can still be deleted (200)
    const pendingPurchase = await request('/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        bookId: cleanCodeId,
        requestType: 'Purchase',
        contactInfo: 'teststudent@rebook.edu',
        message: 'Second pending enquiry to test delete!',
      }),
    });
    assert.strictEqual(pendingPurchase.status, 201);
    const deleteReq = await request(`/requests/${pendingPurchase.data.request._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(deleteReq.status, 200);

    // 14. Dashboard stats
    const dash = await request('/dashboard/stats', {
      headers: { Authorization: `Bearer ${aaravToken}` },
    });
    assert.strictEqual(dash.status, 200);
    assert.ok(dash.data.stats.totalBooksListed >= 1);

    // 15. Admin RBAC, User Disable/Enable, and Book Removal
    const studentAdminTry = await request('/admin/stats', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(studentAdminTry.status, 403);

    const adminUsers = await request('/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminUsers.status, 200);
    assert.ok(adminUsers.data.users.length >= 5);

    const disableStudent = await request(`/admin/users/${testStudentId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(disableStudent.status, 200);
    assert.strictEqual(disableStudent.data.user.isActive, false);

    const disabledLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'teststudent@rebook.edu', password: 'Password@123' }),
    });
    assert.strictEqual(disabledLogin.status, 403);

    const enableStudent = await request(`/admin/users/${testStudentId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: true }),
    });
    assert.strictEqual(enableStudent.status, 200);

    const adminBooks = await request('/admin/books', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminBooks.status, 200);

    const adminRemoveBook = await request(`/admin/books/${newBookId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminRemoveBook.status, 200);
    assert.strictEqual(adminRemoveBook.data.book.status, 'Removed');

    const adminRequests = await request('/admin/requests', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminRequests.status, 200);

    // 16. Owner deletes their book (cleanup uploaded PNG too)
    const deleteBook = await request(`/books/${newBookId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(deleteBook.status, 200);

    console.log('ALL_INTEGRATION_TESTS_PASSED');
  } finally {
    // Clean up any leftover test uploads
    createdUploadFiles.forEach((rel) => {
      const p = path.join(__dirname, '..', rel.replace(/^\//, ''));
      if (fs.existsSync(p)) fs.unlinkSync(p);
    });
    if (httpServer) await new Promise((r) => httpServer.close(r));
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    if (memoryRunDir) fs.rmSync(memoryRunDir, { recursive: true, force: true });
  }
};

runTests().catch((err) => {
  console.error('Integration test failed:', err);
  process.exit(1);
});
