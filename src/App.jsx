import React, { useState, useEffect } from 'react'
import { useConvexAuth, useQuery, useMutation } from 'convex/react'
import { useAuthActions } from '@convex-dev/auth/react'
import { api } from '../convex/_generated/api'
import Auth from './components/Auth'
import './App.css'

function App() {
  const { isAuthenticated, isLoading } = useConvexAuth()
  const { signOut } = useAuthActions()
  const profile = useQuery(api.users.getProfile)
  const ticketsQuery = useQuery(api.tickets.getTickets)
  const tickets = ticketsQuery ?? []
  
  // Track active tab/portal
  const [activeTab, setActiveTab] = useState('dashboard')

  if (isLoading) return <div className="loading-screen">Loading Campuseyes...</div>
  if (!isAuthenticated) return <Auth />

  // Profile might still be loading
  if (profile === undefined) return <div className="loading-screen">Loading profile...</div>

  // If no profile exists yet (just signed up), show profile creation prompt
  if (profile === null) return <ProfileSetup />

  const getPortalName = () => {
    switch (profile.role) {
      case 'student': return 'Student Portal'
      case 'worker': return 'Worker Portal'
      case 'head': return 'Department Head Portal'
      case 'admin': return 'Admin Portal'
      default: return 'Portal'
    }
  }

  return (
    <div className="app-container">
      <nav className="sidebar glass">
        <div className="logo-section">
          <div className="logo-icon">C</div>
          <h1>Campuseyes</h1>
        </div>

        <div className="nav-links">
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            {getPortalName()}
          </button>
          
          <button
            className={`nav-item ${activeTab === 'tickets' ? 'active' : ''}`}
            onClick={() => setActiveTab('tickets')}
          >
            {profile.role === 'student' ? 'My Tickets' : 'Ticket Queue'}
          </button>

          {profile.role === 'student' && (
            <button
              className={`nav-item ${activeTab === 'raise' ? 'active' : ''}`}
              onClick={() => setActiveTab('raise')}
            >
              Raise Ticket
            </button>
          )}
          
          {profile.role === 'head' && (
            <button
              className={`nav-item ${activeTab === 'staff' ? 'active' : ''}`}
              onClick={() => setActiveTab('staff')}
            >
              Manage Staff
            </button>
          )}
        </div>

        <div className="user-profile">
          <div className="avatar">{profile?.fullName?.substring(0, 2).toUpperCase()}</div>
          <div className="user-info">
            <p className="name">{profile?.fullName}</p>
            <p className="role">{profile?.role.toUpperCase()} {profile?.department ? `• ${profile.department}` : ''}</p>
          </div>
          <button className="text-btn logout-btn" onClick={() => signOut()}>Exit</button>
        </div>
      </nav>

      <main className="main-content">
        <header className="top-bar">
          <div className="search-bar glass">
            <input type="text" placeholder="Search IDs or issues..." />
          </div>
          <div className="actions">
            {profile.role === 'student' && (
              <button className="btn btn-primary" onClick={() => setActiveTab('raise')}>
                + New Ticket
              </button>
            )}
          </div>
        </header>

        <section className="view-content" key={activeTab}>
          {activeTab === 'dashboard' && <Dashboard profile={profile} tickets={tickets} setActiveTab={setActiveTab} />}
          {activeTab === 'tickets' && <TicketList profile={profile} tickets={tickets} />}
          {activeTab === 'staff' && profile.role === 'head' && <StaffManagement profile={profile} />}
          {activeTab === 'raise' && profile.role === 'student' && (
            <RaiseTicket
              onSuccess={() => { setActiveTab('tickets') }}
              onCancel={() => setActiveTab('dashboard')}
            />
          )}
        </section>
      </main>
    </div>
  )
}

// Profile setup for new users who signed up but don't have a profile yet
const ProfileSetup = () => {
  const createProfile = useMutation(api.users.createProfile)
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('student')
  const [department, setDepartment] = useState('Maintenance')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createProfile({ 
        fullName, 
        role, 
        department: (role === 'worker' || role === 'head') ? department : undefined 
      })
    } catch (err) {
      alert('Error creating profile: ' + err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-container glass premium-card">
      <div className="auth-header">
        <h1>Complete Your Profile</h1>
        <p className="text-muted">Tell us a bit about yourself</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            className="glass-input"
            placeholder="e.g. Rajiv Singh"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>I am a...</label>
          <div className="role-selector" style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
            <button type="button" className={`role-btn ${role === 'student' ? 'active' : ''}`} onClick={() => setRole('student')}>Student</button>
            <button type="button" className={`role-btn ${role === 'worker' ? 'active' : ''}`} onClick={() => setRole('worker')}>Worker</button>
            <button type="button" className={`role-btn ${role === 'head' ? 'active' : ''}`} onClick={() => setRole('head')}>Head</button>
          </div>
        </div>
        
        {(role === 'worker' || role === 'head') && (
          <div className="form-group">
            <label>Department</label>
            <select className="glass-select" value={department} onChange={e => setDepartment(e.target.value)}>
              <option>Maintenance</option>
              <option>IT Services</option>
              <option>Electrician</option>
              <option>Cleaning</option>
              <option>Academic</option>
              <option>Hostel</option>
            </select>
          </div>
        )}
        
        <button type="submit" className="btn btn-primary full-width" disabled={submitting}>
          {submitting ? 'Saving...' : 'Continue'}
        </button>
      </form>
    </div>
  )
}

const parseSLA = (creationTime) => {
  const elapsed = Date.now() - creationTime
  const total = 48 * 60 * 60 * 1000 // 48 hrs
  const percent = Math.min((elapsed / total) * 100, 100)
  const hoursLeft = Math.max(0, Math.floor((total - elapsed) / (1000 * 60 * 60)))
  
  let statusClass = 'sla-safe'
  if (percent > 90) statusClass = 'sla-danger'
  else if (percent > 60) statusClass = 'sla-warning'

  return { percent, hoursLeft, statusClass }
}

const SLATracker = ({ ticket }) => {
  if (ticket.status === 'Resolved') return <span className="status-badge resolved">Resolved</span>

  const { percent, hoursLeft, statusClass } = parseSLA(ticket._creationTime)
  
  if (ticket.isEscalated) {
    return <span className="escalated-badge">Serious Issue - Escalated</span>
  }

  return (
    <div style={{ width: '100%', maxWidth: '150px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
        <span>{hoursLeft}h left</span>
        <span>48h SLA</span>
      </div>
      <div className="sla-tracker">
        <div className={`sla-progress ${statusClass}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  )
}

const Dashboard = ({ profile, tickets, setActiveTab }) => {
  // Role specific rendering logic
  if (profile.role === 'student') return <StudentDashboard tickets={tickets} setActiveTab={setActiveTab} />
  if (profile.role === 'worker') return <WorkerDashboard tickets={tickets} profile={profile} setActiveTab={setActiveTab} />
  if (profile.role === 'head') return <HeadDashboard tickets={tickets} profile={profile} setActiveTab={setActiveTab} />
  
  // Default Admin Dashboard
  return <HeadDashboard tickets={tickets} profile={profile} setActiveTab={setActiveTab} />
}

const StudentDashboard = ({ tickets, setActiveTab }) => (
  <div className="dashboard-grid">
    <div className="stat-card glass premium-card">
      <h3>Active Tickets</h3>
      <p className="stat-value">{tickets.filter(t => t.status !== 'Resolved').length}</p>
    </div>
    <div className="stat-card glass premium-card">
      <h3>In Progress</h3>
      <p className="stat-value">{tickets.filter(t => t.status === 'In Progress').length}</p>
    </div>
    <div className="stat-card glass premium-card">
      <h3>Resolved</h3>
      <p className="stat-value">{tickets.filter(t => t.status === 'Resolved').length}</p>
    </div>

    <div className="recent-activity glass premium-card full-width">
      <div className="section-header">
        <h3>My Recent Tickets</h3>
        <button className="text-btn" onClick={() => setActiveTab('tickets')}>See all</button>
      </div>
      <div className="recent-list">
        {tickets.slice(0, 5).map(ticket => (
          <div key={ticket._id} className={`ticket-item ${ticket.isEscalated ? 'serious-issue-card' : ''}`}>
            <span className="ticket-id">#{ticket._id.slice(-6)}</span>
            <div className="ticket-info-wrapper">
              <span className="ticket-title">{ticket.title}</span>
            </div>
            <SLATracker ticket={ticket} />
          </div>
        ))}
        {tickets.length === 0 && <p className="text-muted">You haven't raised any tickets.</p>}
      </div>
    </div>
  </div>
)

const WorkerDashboard = ({ tickets, profile, setActiveTab }) => {
  const profileWarnings = profile.warnings || []

  return (
    <div className="dashboard-grid">
      {profileWarnings.length > 0 && (
        <div className="warning-card full-width">
          <p className="warning-text">⚠️ You have {profileWarnings.length} warning(s) from your department head.</p>
          <ul style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            {profileWarnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      <div className="stat-card glass premium-card">
        <h3>My Assigned Tasks</h3>
        <p className="stat-value">{tickets.filter(t => t.assignedTo === profile.userId && t.status !== 'Resolved').length}</p>
      </div>
      <div className="stat-card glass premium-card">
        <h3>Unclaimed in Department</h3>
        <p className="stat-value">{tickets.filter(t => !t.assignedTo && t.category === profile.department).length}</p>
      </div>
      <div className="stat-card glass premium-card">
        <h3>Tasks Completed</h3>
        <p className="stat-value">{tickets.filter(t => t.assignedTo === profile.userId && t.status === 'Resolved').length}</p>
      </div>

      <div className="recent-activity glass premium-card full-width">
        <div className="section-header">
          <h3>Priority Queue (Approaching 48h SLA)</h3>
        </div>
        <div className="recent-list">
          {tickets.filter(t => t.status !== 'Resolved').sort((a,b) => a._creationTime - b._creationTime).slice(0, 5).map(ticket => (
            <div key={ticket._id} className={`ticket-item ${ticket.isEscalated ? 'serious-issue-card' : ''}`}>
              <span className="ticket-id">#{ticket._id.slice(-6)}</span>
              <div className="ticket-info-wrapper" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <span className="ticket-title">{ticket.title}</span>
                <span className="text-muted" style={{ fontSize: '12px' }}>{ticket.category}</span>
              </div>
              <SLATracker ticket={ticket} />
            </div>
          ))}
          {tickets.filter(t => t.status !== 'Resolved').length === 0 && <p className="text-muted">No open tickets in your queue.</p>}
        </div>
      </div>
    </div>
  )
}

const HeadDashboard = ({ tickets, profile, setActiveTab }) => {
  const escalated = tickets.filter(t => t.isEscalated)
  const inProgress = tickets.filter(t => t.status === 'In Progress')
  
  return (
    <div className="dashboard-grid">
      <div className="stat-card glass premium-card" style={{ borderColor: escalated.length > 0 ? 'rgba(239, 68, 68, 0.4)' : 'var(--glass-border)' }}>
        <h3 style={{ color: escalated.length > 0 ? '#ef4444' : 'var(--text-muted)' }}>Serious Issues (Escalated)</h3>
        <p className="stat-value" style={{ color: escalated.length > 0 ? '#ef4444' : 'var(--primary)' }}>{escalated.length}</p>
      </div>
      <div className="stat-card glass premium-card">
        <h3>In Progress</h3>
        <p className="stat-value">{inProgress.length}</p>
      </div>
      <div className="stat-card glass premium-card">
        <h3>Total Resolved</h3>
        <p className="stat-value">{tickets.filter(t => t.status === 'Resolved').length}</p>
      </div>

      {escalated.length > 0 && (
        <div className="recent-activity glass premium-card full-width serious-issue-card">
          <div className="section-header">
            <h3 style={{ color: '#ef4444' }}>Critical Attention Required</h3>
          </div>
          <div className="recent-list">
            {escalated.map(ticket => (
              <div key={ticket._id} className="ticket-item">
                <span className="ticket-id">#{ticket._id.slice(-6)}</span>
                <div className="ticket-info-wrapper">
                  <span className="ticket-title">{ticket.title}</span>
                  <span className="text-muted" style={{fontSize: '12px'}}>Raised by: {ticket.userName}</span>
                </div>
                <span className="escalated-badge">Escalated</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="recent-activity glass premium-card full-width">
        <div className="section-header">
          <h3>Department Overview</h3>
          <button className="text-btn" onClick={() => setActiveTab('tickets')}>See all</button>
        </div>
        <div className="recent-list">
          {tickets.slice(0, 5).map(ticket => (
            <div key={ticket._id} className="ticket-item">
              <span className="ticket-id">#{ticket._id.slice(-6)}</span>
              <div className="ticket-info-wrapper">
                <span className="ticket-title">{ticket.title}</span>
              </div>
              <SLATracker ticket={ticket} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const StaffManagement = ({ profile }) => {
  const staff = useQuery(api.staff.getDepartmentStaff, { department: profile.department || '' })
  const warnWorker = useMutation(api.staff.warnWorker)
  const [warningMsg, setWarningMsg] = useState('')
  const [selectedWorkerId, setSelectedWorkerId] = useState(null)

  const handleWarn = async (workerId) => {
    if (!warningMsg) return alert('Please enter a warning message.')
    try {
      await warnWorker({ workerId, warningMessage: warningMsg })
      setWarningMsg('')
      setSelectedWorkerId(null)
      alert('Warning issued.')
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  return (
    <div className="view-content glass premium-card">
      <h2>Manage Department Staff ({profile.department})</h2>
      <p className="text-muted">Monitor staff performance and issue warnings if SLAs are severely breached.</p>
      
      {!staff ? <p>Loading staff...</p> : (
        <div className="worker-list">
          {staff.map(worker => (
            <div key={worker._id} className="worker-item">
              <div className="worker-details">
                <h4>{worker.fullName}</h4>
                <p>Status: Active Worker</p>
                {worker.warnings?.length > 0 && (
                  <p style={{ color: '#facc15', marginTop: '4px' }}>⚠️ {worker.warnings.length} prior warnings</p>
                )}
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                {selectedWorkerId === worker.userId ? (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input 
                      className="glass-input" 
                      placeholder="Warning reason..." 
                      value={warningMsg}
                      onChange={e => setWarningMsg(e.target.value)}
                      style={{ padding: '8px', fontSize: '13px', width: '200px' }}
                    />
                    <button className="text-btn btn-warning" onClick={() => handleWarn(worker.userId)}>Confirm</button>
                    <button className="text-btn" onClick={() => setSelectedWorkerId(null)}>Cancel</button>
                  </div>
                ) : (
                  <button className="btn btn-secondary btn-warning" onClick={() => setSelectedWorkerId(worker.userId)}>
                    Issue Warning
                  </button>
                )}
              </div>
            </div>
          ))}
          {staff.length === 0 && <p className="text-muted">No workers found in your department.</p>}
        </div>
      )}
    </div>
  )
}

const TicketList = ({ tickets, profile }) => {
  const updateStatus = useMutation(api.tickets.updateTicketStatus)
  const assignTicket = useMutation(api.tickets.assignTicket)
  const [selectedMedia, setSelectedMedia] = useState(null)
  
  const isAuthority = profile.role !== 'student'

  const handleStatusChange = async (ticketId, newStatus) => {
    try {
      await updateStatus({ ticketId, status: newStatus })
    } catch (err) {
      alert('Error updating status: ' + err.message)
    }
  }

  const handleClaim = async (ticketId) => {
    try {
      await assignTicket({ ticketId, workerId: profile.userId })
    } catch (err) {
      alert('Error claiming ticket: ' + err.message)
    }
  }

  return (
    <div className="list-view glass premium-card">
      <div className="section-header">
        <h2>{isAuthority ? 'Queue Management' : 'My Tickets'}</h2>
      </div>
      <div className="table-wrapper">
        <table className="ticket-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              {isAuthority && <th>Student</th>}
              <th>SLA Status</th>
              <th>Status</th>
              <th>Evidence</th>
              {isAuthority && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {tickets.map(ticket => (
              <tr key={ticket._id} style={{ background: ticket.isEscalated ? 'rgba(239, 68, 68, 0.05)' : 'transparent' }}>
                <td className="font-mono">#{ticket._id.slice(-6)}</td>
                <td className="font-semibold">{ticket.title}</td>
                {isAuthority && <td className="text-muted">{ticket.userName}</td>}
                <td><SLATracker ticket={ticket} /></td>
                <td>
                  <span className={`status-badge ${ticket.status.toLowerCase().replace(' ', '-')}`}>
                    {ticket.status}
                  </span>
                </td>
                <td>
                  {ticket.fileUrl ? (
                    <button className="text-btn view-btn" onClick={() => setSelectedMedia(ticket)}>
                      View {ticket.fileType?.startsWith('image/') ? 'Photo' : 'Video'}
                    </button>
                  ) : (
                    <span className="text-muted">None</span>
                  )}
                </td>
                {isAuthority && (
                  <td>
                    {profile.role === 'worker' && !ticket.assignedTo && (
                      <button className="text-btn" style={{ color: 'var(--success)' }} onClick={() => handleClaim(ticket._id)}>Claim Task</button>
                    )}
                    {(profile.role !== 'worker' || ticket.assignedTo === profile.userId) && (
                      <select
                        className="glass-select"
                        value={ticket.status}
                        onChange={(e) => handleStatusChange(ticket._id, e.target.value)}
                        style={{ padding: '6px', fontSize: '13px' }}
                      >
                        <option>Open</option>
                        <option>In Progress</option>
                        <option>Resolved</option>
                      </select>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedMedia && (
        <div className="media-modal-overlay" onClick={() => setSelectedMedia(null)}>
          <div className="media-modal-content glass premium-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Evidence for #{selectedMedia._id.slice(-6)}</h3>
              <button className="close-btn" onClick={() => setSelectedMedia(null)}>×</button>
            </div>
            <div className="modal-body">
              {selectedMedia.fileType?.startsWith('image/') ? (
                <img src={selectedMedia.fileUrl} alt="Evidence" className="media-preview" />
              ) : (
                <video src={selectedMedia.fileUrl} controls className="media-preview" />
              )}
              <div className="ticket-details">
                <p><strong>Status:</strong> {selectedMedia.status}</p>
                <p><strong>Description:</strong> {selectedMedia.description}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const RaiseTicket = ({ onSuccess, onCancel }) => {
  const createTicket = useMutation(api.tickets.createTicket)
  const generateUploadUrl = useMutation(api.tickets.generateUploadUrl)
  const [formData, setFormData] = useState({ title: '', category: 'Maintenance', description: '' })
  const [selectedFile, setSelectedFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) return alert('File is too large. Max 10MB.')
      setSelectedFile(file)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setUploadProgress('Preparing upload...')

    try {
      let fileId = undefined
      let fileType = undefined

      if (selectedFile) {
        setUploadProgress('Uploading file...')
        const postUrl = await generateUploadUrl()
        const result = await fetch(postUrl, {
          method: 'POST',
          headers: { 'Content-Type': selectedFile.type },
          body: selectedFile,
        })
        if (!result.ok) throw new Error('Failed to upload file')
        const { storageId } = await result.json()
        fileId = storageId
        fileType = selectedFile.type
      }

      setUploadProgress('Creating ticket...')
      await createTicket({
        title: formData.title,
        category: formData.category,
        description: formData.description,
        fileId,
        fileType,
      })
      onSuccess()
    } catch (err) {
      alert('Error raising ticket: ' + err.message)
      setSubmitting(false)
      setUploadProgress('')
    }
  }

  return (
    <div className="form-view glass premium-card">
      <h2>Raise a Ticket</h2>
      <p className="text-muted">Report an issue to the university administration. It will be escalated if not resolved in 48 hours.</p>

      <form className="ticket-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Issue Title</label>
          <input
            type="text"
            className="glass-input"
            placeholder="e.g. Projector not working in Auditorium"
            required
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Department Category</label>
            <select
              className="glass-select"
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
            >
              <option>Maintenance</option>
              <option>IT Services</option>
              <option>Electrician</option>
              <option>Cleaning</option>
              <option>Academic</option>
              <option>Hostel</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            className="glass-input"
            rows="4"
            placeholder="Please provide details about the issue..."
            required
            value={formData.description}
            onChange={e => setFormData({ ...formData, description: e.target.value })}
          ></textarea>
        </div>

        <div className="form-group">
          <label>Attach Photo or Video (Optional)</label>
          <input
            type="file"
            className="glass-input"
            accept="image/*,video/*"
            onChange={handleFileChange}
          />
          {selectedFile && <p className="file-info">Selected: {selectedFile.name}</p>}
        </div>

        {uploadProgress && <div className="upload-status">{uploadProgress}</div>}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Processing...' : 'Raise Ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default App
