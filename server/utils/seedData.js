const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Book = require('../models/Book');
const Request = require('../models/Request');
const { ensureDemoCovers } = require('./generateDemoCovers');

const DEMO_BOOKS_TEMPLATE = [
  {
    slug: 'clean-code',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    subject: 'Software Engineering',
    category: 'Programming',
    semester: 'Semester 3',
    condition: 'Like New',
    description:
      '[Demo Listing] A handbook of agile software craftsmanship covering naming, functions, unit testing, and clean architecture practices. Light pencil annotations on two chapters.',
    price: 380,
    listingType: 'Both',
    exchangePreference: 'Design Patterns (GoF) or Refactoring by Martin Fowler',
    ownerIndex: 0,
  },
  {
    slug: 'let-us-c',
    title: 'Let Us C',
    author: 'Yashavant Kanetkar',
    subject: 'C Programming',
    category: 'Programming',
    semester: 'Semester 1',
    condition: 'Good',
    description:
      '[Demo Listing] Classic beginner-friendly C programming textbook with pointers, structures, file handling, and solved exercises. All pages intact.',
    price: 210,
    listingType: 'Sell',
    exchangePreference: '',
    ownerIndex: 1,
  },
  {
    slug: 'database-system-concepts',
    title: 'Database System Concepts',
    author: 'Abraham Silberschatz',
    subject: 'Database Management Systems',
    category: 'Database Management',
    semester: 'Semester 2',
    condition: 'Like New',
    description:
      '[Demo Listing] Seventh edition covering ER modeling, relational algebra, SQL, normalization, transactions, and concurrency control. Essential for MCA DBMS exams.',
    price: 490,
    listingType: 'Both',
    exchangePreference: 'Java: The Complete Reference or Web Technologies book',
    ownerIndex: 0,
  },
  {
    slug: 'operating-system-concepts',
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    subject: 'Operating Systems',
    category: 'Operating Systems',
    semester: 'Semester 2',
    condition: 'Good',
    description:
      '[Demo Listing] Dinosaur book covering CPU scheduling, deadlocks, memory management, virtual memory, and Linux internals. Great condition with clear diagrams.',
    price: 450,
    listingType: 'Exchange',
    exchangePreference: 'Computer Networks by Tanenbaum or Compiler Design',
    ownerIndex: 2,
  },
  {
    slug: 'java-complete-reference',
    title: 'Java: The Complete Reference',
    author: 'Herbert Schildt',
    subject: 'Object-Oriented Programming with Java',
    category: 'Programming',
    semester: 'Semester 3',
    condition: 'New',
    description:
      '[Demo Listing] Comprehensive guide to Java syntax, collections framework, streams, multithreading, and Swing. Unused spare copy.',
    price: 540,
    listingType: 'Both',
    exchangePreference: 'Learning React or Full Stack Web Development guide',
    ownerIndex: 1,
  },
  {
    slug: 'introduction-to-algorithms',
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen',
    subject: 'Design and Analysis of Algorithms',
    category: 'Computer Science',
    semester: 'Semester 2',
    condition: 'Good',
    description:
      '[Demo Listing] CLRS standard textbook on divide-and-conquer, dynamic programming, greedy algorithms, and graph theory. Slightly worn spine, clean interior.',
    price: 620,
    listingType: 'Sell',
    exchangePreference: '',
    ownerIndex: 2,
  },
  {
    slug: 'computer-networks',
    title: 'Computer Networks',
    author: 'Andrew S. Tanenbaum',
    subject: 'Data Communication & Networks',
    category: 'Computer Science',
    semester: 'Semester 3',
    condition: 'Like New',
    description:
      '[Demo Listing] Detailed coverage of OSI & TCP/IP layers, routing algorithms, congestion control, and network security.',
    price: 430,
    listingType: 'Both',
    exchangePreference: 'Operating System Concepts or Cryptography textbook',
    ownerIndex: 0,
  },
  {
    slug: 'artificial-intelligence',
    title: 'Artificial Intelligence: A Modern Approach',
    author: 'Stuart Russell',
    subject: 'Artificial Intelligence',
    category: 'Engineering',
    semester: 'Semester 4',
    condition: 'Like New',
    description:
      '[Demo Listing] Authoritative AI textbook covering search algorithms, knowledge representation, probabilistic reasoning, and machine learning foundations.',
    price: 580,
    listingType: 'Exchange',
    exchangePreference: 'Deep Learning or Pattern Recognition & Machine Learning',
    ownerIndex: 1,
  },
  {
    slug: 'learning-react',
    title: 'Learning React',
    author: 'Alex Banks and Eve Porcello',
    subject: 'Web Development II',
    category: 'Programming',
    semester: 'Semester 4',
    condition: 'New',
    description:
      '[Demo Listing] Modern React development with functional components, hooks, state management, and routing. Ideal for Web Development-II course.',
    price: 360,
    listingType: 'Both',
    exchangePreference: 'Node.js Design Patterns or MongoDB: The Definitive Guide',
    ownerIndex: 2,
  },
  {
    slug: 'head-first-java',
    title: 'Head First Java',
    author: 'Kathy Sierra and Bert Bates',
    subject: 'Java Programming',
    category: 'Programming',
    semester: 'Semester 2',
    condition: 'Fair',
    description:
      '[Demo Listing] Visual, brain-friendly guide to OOP concepts, exception handling, generics, and networking in Java. Highlighted key summaries.',
    price: 260,
    listingType: 'Sell',
    exchangePreference: '',
    ownerIndex: 0,
  },
  {
    slug: 'discrete-mathematics',
    title: 'Discrete Mathematics and Its Applications',
    author: 'Kenneth H. Rosen',
    subject: 'Discrete Mathematics',
    category: 'Mathematics',
    semester: 'Semester 1',
    condition: 'Good',
    description:
      '[Demo Listing] Covers propositional logic, proofs, combinatorics, recurrence relations, graphs, and trees with abundant solved problems.',
    price: 470,
    listingType: 'Sell',
    exchangePreference: '',
    ownerIndex: 1,
  },
  {
    slug: 'gate-cs-handbook',
    title: 'GATE CS & IT Topic-Wise Solved Papers',
    author: 'Made Easy Editorial Board',
    subject: 'Competitive Exam Preparation',
    category: 'Competitive Exams',
    semester: 'General',
    condition: 'Like New',
    description:
      '[Demo Listing] Previous 20 years GATE CS & IT solved questions organized by subject with detailed explanations.',
    price: 320,
    listingType: 'Both',
    exchangePreference: 'Quantitative Aptitude by R.S. Aggarwal or Algorithms book',
    ownerIndex: 2,
  },
];

const seedDatabase = async ({ reset = true } = {}) => {
  ensureDemoCovers(DEMO_BOOKS_TEMPLATE);

  if (reset) {
    await Request.deleteMany({});
    await Book.deleteMany({});
    await User.deleteMany({});
  } else {
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      return { skipped: true };
    }
  }

  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('Admin@123', salt);
  const studentHash = await bcrypt.hash('Student@123', salt);

  const admin = await User.create({
    name: 'Dr. Meera Kulkarni (Admin)',
    email: 'admin@rebook.edu',
    studentId: 'ADMIN-001',
    college: 'ReBook Central Administration',
    passwordHash: adminHash,
    role: 'admin',
    isActive: true,
  });

  const students = await User.insertMany([
    {
      name: 'Aarav Sharma',
      email: 'aarav@rebook.edu',
      studentId: 'MCA2025-014',
      college: 'National Institute of Technology',
      passwordHash: studentHash,
      role: 'student',
      isActive: true,
    },
    {
      name: 'Priya Nair',
      email: 'priya@rebook.edu',
      studentId: 'MCA2025-027',
      college: 'Christ University',
      passwordHash: studentHash,
      role: 'student',
      isActive: true,
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@rebook.edu',
      studentId: 'MCA2025-042',
      college: 'Pune Institute of Computer Technology',
      passwordHash: studentHash,
      role: 'student',
      isActive: true,
    },
  ]);

  const booksToInsert = DEMO_BOOKS_TEMPLATE.map((item) => ({
    title: item.title,
    author: item.author,
    subject: item.subject,
    category: item.category,
    semester: item.semester,
    condition: item.condition,
    description: item.description,
    price: item.price,
    listingType: item.listingType,
    exchangePreference: item.exchangePreference,
    imageUrl: `/uploads/demo/${item.slug}.svg`,
    ownerId: students[item.ownerIndex]._id,
    status: 'Available',
    isDemo: true,
  }));

  const createdBooks = await Book.insertMany(booksToInsert);

  // Create sample requests for immediate dashboard testing
  await Request.insertMany([
    {
      bookId: createdBooks[2]._id, // Database System Concepts (owned by Aarav)
      requesterId: students[1]._id, // Priya
      ownerId: students[0]._id, // Aarav
      requestType: 'Exchange',
      offeredBookTitle: 'Java: The Complete Reference',
      offeredBookDescription: 'Brand new spare copy by Herbert Schildt, 12th edition.',
      contactInfo: 'priya@rebook.edu',
      message: 'Hi Aarav! I need DBMS for Semester 2 and can trade my unused Java book.',
      status: 'Pending',
    },
    {
      bookId: createdBooks[0]._id, // Clean Code (owned by Aarav)
      requesterId: students[2]._id, // Rohan
      ownerId: students[0]._id, // Aarav
      requestType: 'Purchase',
      contactInfo: 'rohan@rebook.edu | +91-9876543210',
      message: 'Interested in buying Clean Code. Can meet near the CS library on Friday.',
      status: 'Pending',
    },
    {
      bookId: createdBooks[3]._id, // Operating System Concepts (owned by Rohan)
      requesterId: students[0]._id, // Aarav
      ownerId: students[2]._id, // Rohan
      requestType: 'Exchange',
      offeredBookTitle: 'Computer Networks',
      offeredBookDescription: 'Tanenbaum 5th Edition in Like New condition.',
      contactInfo: 'aarav@rebook.edu',
      message: 'Would love to swap my Computer Networks copy for your OS textbook.',
      status: 'Pending',
    },
    {
      bookId: createdBooks[1]._id, // Let Us C (owned by Priya)
      requesterId: students[0]._id, // Aarav
      ownerId: students[1]._id, // Priya
      requestType: 'Purchase',
      contactInfo: 'aarav@rebook.edu',
      message: 'Buying this for my junior cousin in Semester 1.',
      status: 'Accepted',
    },
  ]);

  // Mark Let Us C as Reserved since the purchase enquiry was Accepted
  await Book.findByIdAndUpdate(createdBooks[1]._id, { status: 'Reserved' });

  return {
    skipped: false,
    usersCount: students.length + 1,
    booksCount: createdBooks.length,
    requestsCount: 4,
    adminEmail: admin.email,
  };
};

module.exports = { seedDatabase };
