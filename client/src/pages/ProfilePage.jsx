import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import LoadingSpinner from '../components/LoadingSpinner';

const ProfilePage = () => {
  usePageTitle('My Profile');
  const { updateStoredUser } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    college: '',
    studentId: '',
    email: '',
    role: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/users/profile');
        const u = res.data.user;
        setFormData({
          name: u.name || '',
          college: u.college || '',
          studentId: u.studentId || '',
          email: u.email || '',
          role: u.role || 'student',
        });
      } catch (err) {
        setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load profile.') });
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', text: '' });

    if (!formData.name.trim() || !formData.college.trim() || !formData.studentId.trim()) {
      setAlert({ type: 'danger', text: 'Full name, college, and student ID are required.' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/users/profile', {
        name: formData.name.trim(),
        college: formData.college.trim(),
        studentId: formData.studentId.trim(),
      });
      updateStoredUser(res.data.user);
      setAlert({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Could not update profile.') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading profile..." />;

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="rebook-card p-4 p-md-5">
            <h1 className="h3 fw-bold mb-1">Profile Settings</h1>
            <p className="text-muted small mb-4">Keep your student details accurate for book handovers</p>

            {alert.text && (
              <div className={`alert alert-${alert.type} small`}>{alert.text}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">College Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.college}
                  onChange={(e) => setFormData((p) => ({ ...p, college: e.target.value }))}
                  required
                />
              </div>

              <div className="row g-3 mb-4">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Student ID / Roll Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.studentId}
                    onChange={(e) => setFormData((p) => ({ ...p, studentId: e.target.value }))}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Email Address (Read-only)</label>
                  <input
                    type="email"
                    className="form-control bg-light"
                    value={formData.email}
                    readOnly
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-rebook px-4" disabled={saving}>
                {saving ? 'Saving Changes...' : 'Update Profile'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
