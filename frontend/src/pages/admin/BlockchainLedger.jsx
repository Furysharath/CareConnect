import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
  Link2,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Copy
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

function BlockchainLedger() {
  const navigate = useNavigate()
  const [blocks, setBlocks] = useState([])
  const [verification, setVerification] = useState(null)
  const [reportChecks, setReportChecks] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [ledger, chain] = await Promise.all([
        api.get('/blockchain/ledger'),
        api.get('/blockchain/verify')
      ])

      setBlocks(Array.isArray(ledger.data) ? ledger.data : [])
      setVerification(chain.data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load blockchain ledger. Sign in with an Admin account.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const verifyReport = async id => {
    setReportChecks(prev => ({
      ...prev,
      [id]: { loading: true }
    }))

    try {
      const result = await api.get(`/blockchain/reports/${id}/verify`)

      setReportChecks(prev => ({
        ...prev,
        [id]: result.data
      }))
    } catch (err) {
      setReportChecks(prev => ({
        ...prev,
        [id]: {
          valid: false,
          message: err.response?.data?.message || 'Verification failed'
        }
      }))
    }
  }

  const copyHash = async hash => {
    try {
      await navigator.clipboard.writeText(hash)
    } catch {
      // Clipboard may be unavailable
    }
  }

  return (
    <div className="cc-admin-page min-vh-100 bg-light">
      <header className="cc-admin-header navbar bg-white border-bottom sticky-top px-3 px-lg-4 py-3">
        <div className="d-flex align-items-center gap-3">
          <span className="cc-admin-logo">
            <ShieldCheck size={24} />
          </span>

          <div>
            <div className="fw-bold fs-5">CareConnect</div>
            <div className="small text-secondary">
              Blockchain integrity ledger
            </div>
          </div>
        </div>

        <button
          className="btn btn-outline-secondary btn-sm ms-auto"
          onClick={() => navigate('/admin')}
        >
          <ArrowLeft size={16} className="me-1" />
          Admin Dashboard
        </button>
      </header>

      <main className="container-fluid px-3 px-lg-4 py-4 py-lg-5">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
          <div>
            <div className="text-uppercase small fw-bold text-teal mb-2">
              Report integrity
            </div>

            <h1 className="h2 fw-bold mb-1">Blockchain Ledger</h1>

            <p className="text-secondary mb-0">
              Each report hash is recorded in a block linked to the previous block.
            </p>
          </div>

          <button
            className="btn btn-outline-primary d-flex align-items-center gap-2"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? 'cc-spin' : ''}
            />
            Refresh ledger
          </button>
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="card cc-stat-card h-100">
              <div className="card-body">
                <div className="small text-secondary">Total blocks</div>
                <div className="display-6 fw-bold mt-2">
                  {loading ? '—' : blocks.length}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="card cc-stat-card h-100">
              <div className="card-body">
                <div className="small text-secondary">Report records</div>
                <div className="display-6 fw-bold mt-2">
                  {loading
                    ? '—'
                    : blocks.filter(block => block.reportId != null).length}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="card cc-stat-card h-100">
              <div className="card-body">
                <div className="small text-secondary">Chain status</div>

                <div className="mt-3">
                  {loading ? (
                    <span className="text-secondary">Checking…</span>
                  ) : verification?.valid ? (
                    <span className="badge rounded-pill text-bg-success">
                      <CheckCircle2 size={14} className="me-1" />
                      Valid
                    </span>
                  ) : (
                    <span className="badge rounded-pill text-bg-danger">
                      <AlertTriangle size={14} className="me-1" />
                      Invalid
                    </span>
                  )}
                </div>

                <div className="small text-secondary mt-2">
                  {verification?.message || ''}
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className="card cc-admin-table-card">
          <div className="card-header bg-white border-0 p-3 p-lg-4">
            <div className="d-flex align-items-center gap-2">
              <Link2 size={20} className="text-teal" />

              <div>
                <h2 className="h5 fw-bold mb-1">Ledger blocks</h2>
                <p className="small text-secondary mb-0">
                  Block hashes and previous-hash links
                </p>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-3 ps-lg-4">Block</th>
                  <th>Event / Report</th>
                  <th>Report SHA-256</th>
                  <th>Block hash</th>
                  <th className="text-end pe-3 pe-lg-4">Verify</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-5 text-secondary"
                    >
                      <span className="spinner-border spinner-border-sm me-2" />
                      Loading blockchain...
                    </td>
                  </tr>
                ) : blocks.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-5 text-secondary"
                    >
                      No blocks recorded yet. Upload a medical report to create
                      the first report block.
                    </td>
                  </tr>
                ) : (
                  blocks.map(block => (
                    <tr key={block.blockNumber}>
                      <td className="ps-3 ps-lg-4">
                        <span className="badge text-bg-light border">
                          #{block.blockNumber}
                        </span>

                        <div className="small text-secondary mt-1">
                          {block.createdAt
                            ? new Date(block.createdAt).toLocaleString()
                            : ''}
                        </div>
                      </td>

                      <td>
                        <div className="fw-semibold">
                          {block.eventType?.replaceAll('_', ' ')}
                        </div>

                        {block.reportId != null && (
                          <div className="small text-secondary">
                            Report ID: {block.reportId}
                          </div>
                        )}
                      </td>

                      <td>
                        <div
                          className="font-monospace small text-break"
                          style={{ maxWidth: 240 }}
                        >
                          {block.reportHash}
                        </div>

                        {block.reportId != null && (
                          <button
                            className="btn btn-link btn-sm p-0"
                            onClick={() => copyHash(block.reportHash)}
                          >
                            <Copy size={13} className="me-1" />
                            Copy hash
                          </button>
                        )}
                      </td>

                      <td>
                        <div
                          className="font-monospace small text-break"
                          style={{ maxWidth: 260 }}
                        >
                          {block.blockHash}
                        </div>

                        <div className="small text-secondary mt-1">
                          Prev: {block.previousHash?.slice(0, 16)}…
                        </div>
                      </td>

                      <td className="text-end pe-3 pe-lg-4">
                        {block.reportId == null ? (
                          <span className="small text-secondary">
                            Genesis
                          </span>
                        ) : (
                          <div className="d-flex flex-column align-items-end gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              disabled={reportChecks[block.reportId]?.loading}
                              onClick={() => verifyReport(block.reportId)}
                            >
                              <FileCheck size={14} className="me-1" />
                              Verify report
                            </button>

                            {reportChecks[block.reportId] && (
                              <span
                                className={`small ${
                                  reportChecks[block.reportId].valid
                                    ? 'text-success'
                                    : 'text-danger'
                                }`}
                              >
                                {reportChecks[block.reportId].loading
                                  ? 'Checking…'
                                  : reportChecks[block.reportId].message}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <p className="small text-secondary mt-3 mb-0">
          This ledger is stored in the project database and uses SHA-256 hash
          linking. It demonstrates tamper detection; it is not a decentralized
          blockchain network.
        </p>
      </main>
    </div>
  )
}

export default BlockchainLedger