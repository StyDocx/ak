import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Search } from 'lucide-react';

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
}

export default function AuditLogsView({ auditLogs }) {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  const entityTypes = useMemo(() => {
    const set = new Set((auditLogs || []).map((l) => l.entity_type).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (auditLogs || []).filter((log) => {
      if (entityFilter !== 'all' && log.entity_type !== entityFilter) return false;
      if (!q) return true;
      return [
        log.admin_email,
        log.action,
        log.entity_type,
        log.entity_id,
        JSON.stringify(log.new_value || {}),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [auditLogs, search, entityFilter]);

  return (
    <div className="adm-card">
      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={15} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by admin email, action, record ID, or payload..."
          />
        </div>

        <div className="adm-toolbar__filters">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="adm-select"
            aria-label="Filter by entity"
          >
            {entityTypes.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All Record Types' : t}
              </option>
            ))}
          </select>
          <span className="adm-pill-subtle">
            <Lock size={12} /> Immutable Append-Only Log
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="adm-empty-compact">No audit log records match your filter.</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th style={{ width: 32 }} />
                <th>Timestamp</th>
                <th>Administrator</th>
                <th>Action</th>
                <th>Affected Record</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => {
                const isOpen = expandedId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr
                      className="adm-row-clickable"
                      onClick={() => setExpandedId(isOpen ? null : log.id)}
                    >
                      <td>
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </td>
                      <td className="adm-nowrap">{formatDateTime(log.created_at)}</td>
                      <td>
                        <strong>{log.admin_email || 'system'}</strong>
                      </td>
                      <td>
                        <code className="adm-mono-id">{log.action}</code>
                      </td>
                      <td>
                        <span className="adm-pill-subtle">{log.entity_type}</span>{' '}
                        <span className="adm-muted-xs">{log.entity_id}</span>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="adm-audit-detail-row">
                        <td colSpan={5}>
                          <div className="adm-grid-2">
                            <div>
                              <span className="adm-label">Previous Value</span>
                              <pre className="adm-code adm-code--sm">
                                {log.previous_value
                                  ? JSON.stringify(log.previous_value, null, 2)
                                  : 'null'}
                              </pre>
                            </div>
                            <div>
                              <span className="adm-label">New Value</span>
                              <pre className="adm-code adm-code--sm">
                                {log.new_value
                                  ? JSON.stringify(log.new_value, null, 2)
                                  : 'null'}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
