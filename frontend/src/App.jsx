import { useEffect, useMemo, useState } from 'react'

import BaleTable from './components/BaleTable'
import {
  createBalePost,
  getGinnerRecent,
  getGinnerSummary,
  getMyBalePosts,
  loginUser,
  markBalePickedUp,
  registerUser,
} from './lib/api'
import { clearSession, loadSession, saveSession } from './lib/session'

const emptyAuth = {
  name: '',
  email: '',
  password: '',
  role: 'farmer',
}

const emptyBale = {
  bale_count: '',
  field_name: '',
  status: 'available',
}

export default function App() {
  const [mode, setMode] = useState('login')
  const [authForm, setAuthForm] = useState(emptyAuth)
  const [baleForm, setBaleForm] = useState(emptyBale)
  const [session, setSession] = useState(() => loadSession())
  const [posts, setPosts] = useState([])
  const [ginnerSummary, setGinnerSummary] = useState({ total_bales: 0, total_loads: 0, field_breakdown: [] })
  const [recentPosts, setRecentPosts] = useState([])
  const [pickupAmounts, setPickupAmounts] = useState({})
  const [authError, setAuthError] = useState('')
  const [inventoryError, setInventoryError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [inventoryLoading, setInventoryLoading] = useState(false)
  const [ginnerLoading, setGinnerLoading] = useState(false)

  const userName = session?.user?.name || 'Crew Member'
  const isGinner = session?.user?.role === 'ginner'
  const selectedRoleLabel = authForm.role === 'ginner' ? 'Ginner' : 'Farmer'
  const totalBales = useMemo(
    () => posts.reduce((sum, post) => sum + Number(post.bale_count || 0), 0),
    [posts],
  )

  async function refreshPosts(activeSession = session) {
    if (!activeSession?.token?.access_token) return

    setInventoryLoading(true)
    setInventoryError('')
    try {
      const data = await getMyBalePosts(activeSession.token.access_token)
      setPosts(data)
    } catch (error) {
      setInventoryError(error.message)
    } finally {
      setInventoryLoading(false)
    }
  }

  async function refreshGinnerData(activeSession = session) {
    if (!activeSession?.token?.access_token) return

    setGinnerLoading(true)
    setInventoryError('')
    try {
      const [summary, recent] = await Promise.all([
        getGinnerSummary(activeSession.token.access_token),
        getGinnerRecent(activeSession.token.access_token),
      ])
      setGinnerSummary(summary)
      setRecentPosts(recent)
      setPickupAmounts((current) => {
        const nextAmounts = { ...current }
        for (const post of recent) {
          if (!nextAmounts[post.id]) {
            nextAmounts[post.id] = Math.min(8, post.remaining_bales || post.bale_count || 1)
          }
        }
        return nextAmounts
      })
    } catch (error) {
      setInventoryError(error.message)
    } finally {
      setGinnerLoading(false)
    }
  }

  useEffect(() => {
    if (session?.token?.access_token) {
      if (session?.user?.role === 'ginner') {
        refreshGinnerData(session)
      } else {
        refreshPosts(session)
      }
    }
  }, [session])

  async function handleAuthSubmit(event) {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')

    try {
      const payload =
        mode === 'register'
          ? authForm
          : { email: authForm.email, password: authForm.password }

      const data = mode === 'register' ? await registerUser(payload) : await loginUser(payload)
      setSession(data)
      saveSession(data)
      setAuthForm(emptyAuth)
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleCreatePost(event) {
    event.preventDefault()
    if (!session?.token?.access_token) return

    const parsedBaleCount = Number.parseInt(String(baleForm.bale_count), 10)
    if (!Number.isInteger(parsedBaleCount) || parsedBaleCount <= 0) {
      setInventoryError('Bale count must be a whole number greater than 0.')
      return
    }

    setInventoryLoading(true)
    setInventoryError('')
    try {
      await createBalePost(
        {
          bale_count: parsedBaleCount,
          field_name: baleForm.field_name.trim() || null,
          status: baleForm.status,
        },
        session.token.access_token,
      )
      setBaleForm(emptyBale)
      await refreshPosts(session)
    } catch (error) {
      setInventoryError(error.message)
      setInventoryLoading(false)
    }
  }

  function handleLogout() {
    clearSession()
    setSession(null)
    setPosts([])
    setRecentPosts([])
    setGinnerSummary({ total_bales: 0, field_breakdown: [] })
    setMode('login')
    setInventoryError('')
  }

  async function handleMarkPickedUp(postId) {
    if (!session?.token?.access_token) return

    const pickedUpBales = Number.parseInt(String(pickupAmounts[postId] ?? 8), 10)
    if (!Number.isInteger(pickedUpBales) || pickedUpBales <= 0) {
      setInventoryError('Pickup quantity must be a whole number greater than 0.')
      return
    }

    setGinnerLoading(true)
    setInventoryError('')
    try {
      await markBalePickedUp(postId, pickedUpBales, session.token.access_token)
      await refreshGinnerData(session)
    } catch (error) {
      setInventoryError(error.message)
      setGinnerLoading(false)
    }
  }

  if (!session) {
    return (
      <main className="page-shell auth-shell">
        <section className="hero-card">
          <p className="eyebrow">Cotton Crew MVP</p>
          <h1>Track cotton inventory without spreadsheets chasing you down.</h1>
          <p className="hero-copy">
            Farmers can post field inventory, and ginners can monitor pickup-ready bales from one shared workspace.
          </p>
          <div className="role-overview">
            <article className="role-card">
              <span className="role-badge">Farmer</span>
              <p>Register an account, log bale counts from the field, and keep your posted inventory organized.</p>
            </article>
            <article className="role-card">
              <span className="role-badge">Ginner</span>
              <p>Register as a ginner to review farmer activity, see totals by field, and mark bales as picked up.</p>
            </article>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-toggle">
            <button
              className={mode === 'login' ? 'active' : ''}
              onClick={() => setMode('login')}
              type="button"
            >
              Login
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              onClick={() => setMode('register')}
              type="button"
            >
              Register
            </button>
          </div>

          <form className="stack" onSubmit={handleAuthSubmit}>
            <div className="role-selector" aria-label="Account type">
              <button
                className={authForm.role === 'farmer' ? 'active' : ''}
                onClick={() => setAuthForm({ ...authForm, role: 'farmer' })}
                type="button"
              >
                <span>Farmer</span>
                <small>Post and track your own bale inventory</small>
              </button>
              <button
                className={authForm.role === 'ginner' ? 'active' : ''}
                onClick={() => setAuthForm({ ...authForm, role: 'ginner' })}
                type="button"
              >
                <span>Ginner</span>
                <small>Review inventory across farmers and manage pickup flow</small>
              </button>
            </div>

            {mode === 'register' && (
              <label>
                Full name
                <input
                  value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                  placeholder="Kavin Farmer"
                  required
                />
              </label>
            )}

            <p className="muted-text auth-helper">
              {mode === 'register'
                ? `Creating a ${selectedRoleLabel.toLowerCase()} account.`
                : `Logging into the ${selectedRoleLabel.toLowerCase()} portal with your existing account.`}
            </p>

            <label>
              Email
              <input
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                placeholder="farmer@example.com"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                placeholder="Minimum 8 characters"
                required
              />
            </label>

            {authError ? <p className="error-text">{authError}</p> : null}

            <button className="primary-button" disabled={authLoading} type="submit">
              {authLoading ? 'Working...' : mode === 'register' ? 'Create account' : 'Log in'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  if (isGinner) {
    return (
      <main className="page-shell dashboard-shell">
        <section className="dashboard-header">
          <div>
            <p className="eyebrow">Ginner Dashboard</p>
            <h1>Welcome back, {userName}</h1>
            <p className="hero-copy">Track all available bale inventory across farmers.</p>
          </div>

          <div className="header-actions">
            <div className="metric-card">
              <span>Total available bales</span>
              <strong>{ginnerSummary.total_bales}</strong>
            </div>
            <div className="metric-card">
              <span>Truck loads needed</span>
              <strong>{ginnerSummary.total_loads}</strong>
            </div>
            <button className="ghost-button" onClick={handleLogout} type="button">
              Logout
            </button>
          </div>
        </section>

        <section className="dashboard-grid ginner-grid">
          <article className="panel-card">
            <div className="section-heading">
              <div>
                <h2>Inventory by field</h2>
              </div>
            </div>
            {!ginnerSummary.field_breakdown.length ? (
              <p className="muted-text">No available inventory.</p>
            ) : (
              <ul className="simple-list">
                {ginnerSummary.field_breakdown.map((item) => (
                  <li key={item.field_name}>
                    <span>{item.field_name}</span>
                    <strong>
                      {item.total} bales / {item.loads_required} loads
                    </strong>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="panel-card">
            <div className="section-heading">
              <div>
                <h2>Recent activity</h2>
              </div>
              <button className="ghost-button" disabled={ginnerLoading} onClick={() => refreshGinnerData(session)} type="button">
                Refresh
              </button>
            </div>
            {inventoryError ? <p className="error-text">{inventoryError}</p> : null}
            {!recentPosts.length ? (
              <p className="muted-text">No recent bale posts.</p>
            ) : (
              <ul className="simple-list">
                {recentPosts.map((post) => (
                  <li key={post.id}>
                    <div>
                      <strong>
                        +{post.remaining_bales} bales remaining / {post.loads_required} loads
                      </strong>
                      <span>
                        {' '}
                        ({post.field_name || 'Unspecified'}) by {post.farmer_name}
                      </span>
                      <div className="pickup-hint">
                        {post.picked_up_bales}/{post.bale_count} bales already picked up
                      </div>
                    </div>
                    <div className="row-actions">
                      <span className="status-pill">{post.status}</span>
                      {post.status !== 'picked_up' ? (
                        <div className="pickup-controls">
                          <input
                            aria-label={`Pickup quantity for ${post.id}`}
                            className="pickup-input"
                            max={post.remaining_bales}
                            min="1"
                            onChange={(event) =>
                              setPickupAmounts((current) => ({ ...current, [post.id]: event.target.value }))
                            }
                            type="number"
                            value={pickupAmounts[post.id] ?? Math.min(8, post.remaining_bales || post.bale_count || 1)}
                          />
                          <button
                            className="ghost-button"
                            disabled={ginnerLoading || !post.remaining_bales}
                            onClick={() => handleMarkPickedUp(post.id)}
                            type="button"
                          >
                            Mark Pickup
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>
      </main>
    )
  }

  return (
    <main className="page-shell dashboard-shell">
      <section className="dashboard-header">
        <div>
          <p className="eyebrow">Inventory Dashboard</p>
          <h1>Welcome back, {userName}</h1>
          <p className="hero-copy">Post new module counts and review the cotton you already have marked as available.</p>
        </div>

        <div className="header-actions">
          <div className="metric-card">
            <span>Total posted bales</span>
            <strong>{totalBales}</strong>
          </div>
          <button className="ghost-button" onClick={handleLogout} type="button">
            Logout
          </button>
        </div>
      </section>

      <section className="dashboard-grid">
        <article className="panel-card form-card">
          <h2>Post bale inventory</h2>
          <form className="stack" onSubmit={handleCreatePost}>
            <label>
              Bale count
              <input
                type="number"
                min="1"
                value={baleForm.bale_count}
                onChange={(event) => setBaleForm({ ...baleForm, bale_count: event.target.value })}
                placeholder="120"
                required
              />
            </label>

            <label>
              Field name
              <input
                value={baleForm.field_name}
                onChange={(event) => setBaleForm({ ...baleForm, field_name: event.target.value })}
                placeholder="South Field"
              />
            </label>

            <label>
              Status
              <select
                value={baleForm.status}
                onChange={(event) => setBaleForm({ ...baleForm, status: event.target.value })}
              >
                <option value="available">Available</option>
                <option value="pending">Pending</option>
                <option value="sold">Sold</option>
              </select>
            </label>

            <button className="primary-button" disabled={inventoryLoading} type="submit">
              {inventoryLoading ? 'Saving...' : 'Post inventory'}
            </button>
          </form>
        </article>

        <article className="panel-card table-card">
          <div className="section-heading">
            <div>
              <h2>Your posted inventory</h2>
              <p>Every bale post tied to your account appears here.</p>
            </div>
            <button className="ghost-button" disabled={inventoryLoading} onClick={() => refreshPosts(session)} type="button">
              Refresh
            </button>
          </div>

          {inventoryError ? <p className="error-text">{inventoryError}</p> : null}
          {inventoryLoading && !posts.length ? <p className="muted-text">Loading inventory...</p> : null}
          <BaleTable posts={posts} />
        </article>
      </section>
    </main>
  )
}
