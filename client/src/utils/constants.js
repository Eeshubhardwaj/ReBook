export const BOOK_CATEGORIES = [
  'Computer Science',
  'Programming',
  'Mathematics',
  'Database Management',
  'Operating Systems',
  'Engineering',
  'Literature',
  'Competitive Exams',
  'Other',
];

export const FEATURED_CATEGORIES = [
  { name: 'Computer Science', icon: 'bi-cpu' },
  { name: 'Programming', icon: 'bi-code-slash' },
  { name: 'Mathematics', icon: 'bi-calculator' },
  { name: 'Database Management', icon: 'bi-database' },
  { name: 'Operating Systems', icon: 'bi-hdd-stack' },
  { name: 'Engineering', icon: 'bi-gear' },
  { name: 'Literature', icon: 'bi-book' },
  { name: 'Competitive Exams', icon: 'bi-award' },
];

export const BOOK_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export const LISTING_TYPES = [
  { value: 'Sell', label: 'For Sale' },
  { value: 'Exchange', label: 'For Exchange' },
  { value: 'Both', label: 'Both (Sale & Exchange)' },
];

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
  'General',
];

export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

export const resolveImageUrl = (imageUrl) => {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${SERVER_URL}${imageUrl}`;
};

export const formatPrice = (price) => {
  if (price === 0 || price === '0') return 'Free / Exchange';
  return `₹${Number(price).toLocaleString('en-IN')}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const REQUEST_STATUS_BADGES = {
  Pending: 'bg-warning text-dark',
  Accepted: 'bg-success text-white',
  Rejected: 'bg-danger text-white',
  Cancelled: 'bg-secondary text-white',
  Completed: 'bg-primary text-white',
};

export const BOOK_STATUS_BADGES = {
  Available: 'bg-success text-white',
  Reserved: 'bg-warning text-dark',
  Completed: 'bg-primary text-white',
  Removed: 'bg-danger text-white',
};

export const getRequestStatusBadgeClass = (status) =>
  REQUEST_STATUS_BADGES[status] || 'bg-secondary text-white';

export const getBookStatusBadgeClass = (status) =>
  BOOK_STATUS_BADGES[status] || 'bg-secondary text-white';
