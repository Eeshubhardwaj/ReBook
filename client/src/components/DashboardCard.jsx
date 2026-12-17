const DashboardCard = ({ title, value, icon, subtitle }) => {
  return (
    <div className="dashboard-stat-card h-100 d-flex align-items-center justify-content-between gap-3">
      <div>
        <div className="text-muted small fw-semibold">{title}</div>
        <div className="fs-3 fw-bold text-dark my-1">{value}</div>
        {subtitle && (
          <div className="text-muted" style={{ fontSize: '0.78rem' }}>
            {subtitle}
          </div>
        )}
      </div>
      <div className="stat-icon-box flex-shrink-0">
        <i className={`bi ${icon}`} />
      </div>
    </div>
  );
};

export default DashboardCard;
