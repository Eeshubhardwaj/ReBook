import { useEffect, useState, useCallback } from 'react';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import RequestCard from '../components/RequestCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const RequestsPage = () => {
  usePageTitle('Requests & Enquiries');
  const [activeTab, setActiveTab] = useState('incoming');
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [alert, setAlert] = useState({ type: '', text: '' });

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [inRes, sentRes] = await Promise.all([
        api.get('/requests/incoming'),
        api.get('/requests/sent'),
      ]);
      setIncoming(inRes.data.requests || []);
      setSent(sentRes.data.requests || []);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load requests.') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleStatusUpdate = async (requestId, status) => {
    setActionLoadingId(requestId);
    setAlert({ type: '', text: '' });
    try {
      const res = await api.patch(`/requests/${requestId}/status`, { status });
      setAlert({ type: 'success', text: res.data.message || `Request marked as ${status}.` });
      await loadRequests();
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Could not update request.') });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelRequest = async (requestId) => {
    setActionLoadingId(requestId);
    setAlert({ type: '', text: '' });
    try {
      const res = await api.delete(`/requests/${requestId}`);
      setAlert({ type: 'success', text: res.data.message || 'Request cancelled.' });
      await loadRequests();
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Could not cancel request.') });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Request Management</h1>
        <p className="text-muted small mb-0">
          Review incoming purchase enquiries and exchange offers, or manage requests you have sent.
        </p>
      </div>

      {alert.text && (
        <div className={`alert alert-${alert.type} alert-dismissible`}>
          {alert.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert({ type: '', text: '' })}
          />
        </div>
      )}

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'incoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('incoming')}
          >
            <i className="bi bi-inbox me-2" />
            Incoming Requests ({incoming.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === 'sent' ? 'active' : ''}`}
            onClick={() => setActiveTab('sent')}
          >
            <i className="bi bi-send me-2" />
            Sent Requests ({sent.length})
          </button>
        </li>
      </ul>

      {loading ? (
        <LoadingSpinner message="Loading requests..." />
      ) : activeTab === 'incoming' ? (
        incoming.length === 0 ? (
          <EmptyState
            icon="bi-inbox"
            title="No incoming requests yet"
            description="When other students send purchase enquiries or exchange requests for your books, they will appear here."
            actionLabel="View My Listings"
            actionTo="/my-listings"
          />
        ) : (
          incoming.map((reqItem) => (
            <RequestCard
              key={reqItem._id}
              request={reqItem}
              mode="incoming"
              actionLoadingId={actionLoadingId}
              onUpdateStatus={handleStatusUpdate}
            />
          ))
        )
      ) : sent.length === 0 ? (
        <EmptyState
          icon="bi-send"
          title="No sent requests yet"
          description="Browse available textbooks and send a purchase enquiry or book exchange request."
          actionLabel="Browse Books"
          actionTo="/books"
        />
      ) : (
        sent.map((reqItem) => (
          <RequestCard
            key={reqItem._id}
            request={reqItem}
            mode="sent"
            actionLoadingId={actionLoadingId}
            onUpdateStatus={handleStatusUpdate}
            onCancel={handleCancelRequest}
          />
        ))
      )}
    </div>
  );
};

export default RequestsPage;
