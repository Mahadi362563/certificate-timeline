import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { supabase } from './supabaseClient'

const DEFAULT_SECTION_ORDER = [
  'learning_timeline',
  'profile_documents',
  'personal_information',
  'professional_certifications',
  'other_certifications',
]

const BUILT_IN_PROFILE_SECTIONS = [
  { section_key: 'learning_timeline', section_type: 'timeline', title: 'Learning timeline' },
  { section_key: 'profile_documents', section_type: 'documents', title: 'Documents' },
  { section_key: 'personal_information', section_type: 'personal_information', title: 'Personal Information' },
  { section_key: 'professional_certifications', section_type: 'professional_certifications', title: 'Professional Certifications' },
  { section_key: 'other_certifications', section_type: 'other_certifications', title: 'Other Certifications' },
]

function isMissingThumbnailColumnError(error) {
  return error?.code === '42703'
    || (error?.code === 'PGRST204' && error.message?.includes("'thumbnail_url'"))
}

function getOrderedProfileSections(sectionOrder, customSections = []) {
  const builtInSections = BUILT_IN_PROFILE_SECTIONS.map((section) => ({ ...section, id: section.section_key }))
  const customSectionList = customSections.map((section) => ({
    ...section,
    section_key: `custom:${section.id}`,
    section_type: 'custom',
  }))
  const sectionByKey = new Map(
    [...builtInSections, ...customSectionList].map((section) => [section.section_key, section]),
  )
  const requestedOrder = Array.isArray(sectionOrder) ? sectionOrder : []
  const orderedKeys = [...requestedOrder, ...DEFAULT_SECTION_ORDER, ...customSectionList.map((section) => section.section_key)]
  const seen = new Set()

  return orderedKeys.flatMap((key) => {
    if (seen.has(key) || !sectionByKey.has(key)) return []
    seen.add(key)
    return [sectionByKey.get(key)]
  })
}

function getDashboardSectionId(section) {
  if (section.section_type === 'timeline') return 'timeline'
  if (section.section_type === 'documents') return 'profile-documents'
  if (section.section_type === 'personal_information') return 'personal-information'
  if (section.section_type === 'professional_certifications') return 'professional-certifications'
  if (section.section_type === 'other_certifications') return 'other-certifications'
  return `custom-section-${section.id}`
}

function LoadingScreen({ message }) {
  return (
    <main className="loading-screen" role="status" aria-live="polite">
      <div className="loading-card">
        <span className="loading-brand-mark" aria-hidden="true">CT</span>
        <p className="loading-brand-name">certificate <strong>timeline</strong></p>
        <div className="loading-indicator" aria-hidden="true"><span /></div>
        <p className="loading-message">{message}</p>
      </div>
    </main>
  )
}

function SignIn() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function submitEmailPassword(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    const result = mode === 'signup'
      ? await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}dashboard`,
        },
      })
      : await supabase.auth.signInWithPassword({ email, password })

    if (result.error) {
      setError(result.error.message)
      setLoading(false)
      return
    }

    if (mode === 'signup' && !result.data.session) {
      setMessage('Account created. Check your email to confirm your address, then sign in.')
      setPassword('')
    }
    setLoading(false)
  }

  async function signInWithGoogle() {
    setLoading(true)
    setError('')
    setMessage('')

    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}dashboard`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })

    if (signInError) {
      setError(signInError.message)
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="signin-shell">
        <header className="signin-nav">
          <Link className="signin-brand" to="/signin" aria-label="Certificate Timeline home">
            <span className="signin-brand-mark" aria-hidden="true">CT</span>
            <span>certificate <strong>timeline</strong></span>
          </Link>
          <p className="signin-nav-note"><span aria-hidden="true" /> Your learning, made visible</p>
        </header>

        <section className="signin-hero">
          <div className="signin-copy">
            <p className="signin-eyebrow"><span>01</span> YOUR JOURNEY, IN FOCUS</p>
            <h1>Every step<br />adds to your <em>story.</em></h1>
            <p className="signin-description">
              Keep certificates, learning milestones and supporting documents in one
              thoughtful profile you can share when you are ready.
            </p>

            {error && <p className="signin-error" role="alert">{error}</p>}
            {message && <p className="signin-success" role="status">{message}</p>}
            <form className="signin-email-form" onSubmit={submitEmailPassword}>
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={mode === 'signup' ? 8 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              {mode === 'signup' && <p className="signin-password-note">Use a unique password for this app, not your Gmail password. At least 8 characters.</p>}
              <button className="signin-email-button" type="submit" disabled={loading}>
                {loading ? 'Please wait…' : mode === 'signup' ? 'Create account with email' : 'Sign in with email'}
              </button>
              <button
                className="signin-mode-toggle"
                type="button"
                disabled={loading}
                onClick={() => {
                  setMode((current) => current === 'signup' ? 'signin' : 'signup')
                  setError('')
                  setMessage('')
                }}
              >
                {mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}
              </button>
            </form>
            <div className="signin-divider"><span>or</span></div>
            <button className="signin-google-button" type="button" onClick={signInWithGoogle} disabled={loading}>
              <span className="signin-google-mark" aria-hidden="true">G</span>
              <span>{loading ? 'Opening Google…' : 'Continue with Google'}</span>
              <span className="signin-button-arrow" aria-hidden="true">→</span>
            </button>
            <p className="signin-secure-note">Continue with Google or use your email and app password.</p>

            <div className="signin-promise">
              <span className="signin-promise-mark" aria-hidden="true">✓</span>
              <p><strong>Your story. Your pace.</strong><br />Choose what to share and when.</p>
            </div>
          </div>

          <div className="signin-visual">
            <figure className="signin-photo-main">
              <img
                src="https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=1200"
                alt="A group sharing ideas around a table"
                loading="eager"
                referrerPolicy="no-referrer"
              />
              <figcaption>
                <span>PROGRESS, NOT PERFECTION</span>
                <strong>Make room for<br />every next step.</strong>
              </figcaption>
            </figure>

            <figure className="signin-photo-detail">
              <img
                src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=85"
                alt="Colleagues collaborating on a laptop"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </figure>

            <div className="signin-milestone-card">
              <span className="signin-milestone-icon" aria-hidden="true">✦</span>
              <div>
                <span className="signin-card-label">A MOMENT WORTH KEEPING</span>
                <strong>Course completed</strong>
                <small>Another step in your story</small>
              </div>
            </div>

            <div className="signin-share-card">
              <span className="signin-share-mark" aria-hidden="true">↗</span>
              <span><strong>One thoughtful profile.</strong><br />Ready to share.</span>
            </div>
          </div>
        </section>

        <section className="signin-features" aria-label="What you can do with Certificate Timeline">
          <article>
            <span>01</span>
            <div>
              <h2>A clear timeline</h2>
              <p>Bring learning milestones together in one easy-to-follow story.</p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h2>Documents, kept separate</h2>
              <p>Show public documents below your timeline, not among its milestones.</p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h2>Share on your terms</h2>
              <p>Choose what is public and share your profile with one link.</p>
            </div>
          </article>
        </section>

        <footer className="signin-footer">
          <span>Certificate Timeline</span>
          <span>Built for every next step.</span>
        </footer>
      </div>
    </main>
  )
}

function ProtectedRoute({ session, children }) {
  if (session === null) return <Navigate to="/signin" replace />
  if (session === undefined) return <LoadingScreen message="Checking your session…" />
  return children
}

function Dashboard({ session, onSignOut }) {
  const [profile, setProfile] = useState(undefined)
  const [profileSections, setProfileSections] = useState([])
  const [profileSectionsError, setProfileSectionsError] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [slug, setSlug] = useState('')
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [passwordFormOpen, setPasswordFormOpen] = useState(false)
  const [accountPassword, setAccountPassword] = useState('')
  const [confirmAccountPassword, setConfirmAccountPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => {
    async function loadProfile() {
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select('id, slug, display_name, headline, bio, avatar_url, is_public, section_order')
        .eq('id', session.user.id)
        .maybeSingle()

      if (loadError) {
        setError(loadError.message)
        setProfile(null)
        return
      }

      setProfile(data)
      if (data) {
        setDisplayName(data.display_name || '')
        setSlug(data.slug || '')
        setHeadline(data.headline || '')
        setBio(data.bio || '')
        setAvatarUrl(data.avatar_url || '')
        setIsPublic(data.is_public)
      }
    }

    loadProfile()
  }, [session.user.id])

  useEffect(() => {
    if (!profile?.id) {
      setProfileSections([])
      return undefined
    }

    let active = true
    async function loadProfileSections() {
      setProfileSectionsError('')
      const { data, error: loadError } = await supabase
        .from('profile_sections')
        .select('id, title, is_public, created_at')
        .eq('profile_id', profile.id)
        .order('created_at', { ascending: true })

      if (!active) return
      if (loadError) {
        setProfileSectionsError(loadError.message)
        setProfileSections([])
        return
      }
      setProfileSections(data || [])
    }

    loadProfileSections()
    return () => { active = false }
  }, [profile?.id])

  function normalizeSlug(value) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30)
      .replace(/-+$/g, '')
  }

  function makeSlug(value) {
    const generated = normalizeSlug(value)
    return generated.length >= 3
      ? generated
      : `learner-${session.user.id.slice(0, 6)}`
  }

  function makeUniqueSlug(value) {
    const baseSlug = makeSlug(value)
    const suffix = session.user.id.replace(/-/g, '').slice(0, 8)
    const baseLength = 30 - suffix.length - 1
    return `${baseSlug.slice(0, baseLength).replace(/-+$/g, '')}-${suffix}`
  }

  function isSafeWebUrl(value) {
    if (!value) return true
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setSaved(false)

    if (!displayName.trim()) {
      setError('Display name is required.')
      return
    }

    const customSlug = slug.trim()
    const profileSlug = normalizeSlug(customSlug || makeSlug(displayName))
    if (!/^[a-z0-9-]{3,30}$/.test(profileSlug)) {
      setError('The profile URL name must use 3–30 lowercase letters, numbers, or hyphens.')
      return
    }

    if (!isSafeWebUrl(avatarUrl)) {
      setError('Avatar URL must start with http:// or https://.')
      return
    }

    setLoading(true)

    const profileData = {
      id: session.user.id,
      slug: profileSlug,
      display_name: displayName.trim(),
      headline: headline.trim() || null,
      bio: bio.trim() || null,
      avatar_url: avatarUrl.trim() || null,
      is_public: isPublic,
    }

    let { data, error: saveError } = await supabase
      .from('profiles')
      .upsert(profileData)
      .select()
      .single()

    if (saveError?.code === '23505' && !customSlug) {
      profileData.slug = makeUniqueSlug(displayName)
      const retry = await supabase
        .from('profiles')
        .upsert(profileData)
        .select()
        .single()
      data = retry.data
      saveError = retry.error
    }

    setLoading(false)

    if (saveError) {
      if (saveError.code === '23505') {
        setError(customSlug
          ? 'That custom URL is already taken. Clear it to use an automatic URL, or choose another.'
          : 'We could not create a unique URL automatically. Please choose a custom URL and try again.')
      } else {
        setError(saveError.message)
      }
      return
    }

    setProfile(data)
    setSlug(data.slug)
    setLinkCopied(false)
    setSaved(true)
  }

  const previewSlug = slug.trim() || (displayName.trim() ? makeSlug(displayName) : '')
  const orderedSections = getOrderedProfileSections(profile?.section_order, profileSections)

  async function copyProfileLink() {
    if (!profile || profile.slug !== previewSlug) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${import.meta.env.BASE_URL}u/${previewSlug}`)
      setLinkCopied(true)
    } catch {
      setError('Copy was blocked by the browser. Select the profile URL and copy it manually.')
    }
  }

  async function saveAccountPassword(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordMessage('')

    if (accountPassword !== confirmAccountPassword) {
      setPasswordError('The passwords do not match.')
      return
    }

    setPasswordSaving(true)
    const { error: updateError } = await supabase.auth.updateUser({ password: accountPassword })
    setPasswordSaving(false)

    if (updateError) {
      setPasswordError(updateError.message)
      return
    }

    setAccountPassword('')
    setConfirmAccountPassword('')
    setPasswordMessage('Password saved. You can now sign in with this email and password.')
  }

  if (profile === undefined) {
    return <LoadingScreen message="Loading your profile…" />
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-eyebrow">YOUR LEARNING WORKSPACE</p>
          <h1>{profile ? `Welcome back, ${profile.display_name}` : 'Build your profile'}</h1>
          <p>Manage your profile, timeline, and documents in one place.</p>
        </div>
        <div className="dashboard-header-actions">
          {profile?.is_public && (
            <a
              className="dashboard-view-button"
              href={`${import.meta.env.BASE_URL}u/${profile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              View public profile <span aria-hidden="true">↗</span>
            </a>
          )}
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setPasswordFormOpen((open) => !open)
              setPasswordError('')
              setPasswordMessage('')
            }}
          >
            {passwordFormOpen ? 'Cancel password change' : 'Set / change email password'}
          </button>
          <button type="button" className="secondary-button" onClick={onSignOut}>Sign out</button>
        </div>
      </header>

      {passwordFormOpen && (
        <form className="account-password-card" onSubmit={saveAccountPassword}>
          <div>
            <h2>Set a password for your account</h2>
            <p>This uses {session.user.email} and keeps your existing profile. Choose a unique password; do not use your Gmail password.</p>
          </div>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={accountPassword}
              onChange={(event) => setAccountPassword(event.target.value)}
              required
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirmAccountPassword}
              onChange={(event) => setConfirmAccountPassword(event.target.value)}
              required
            />
          </label>
          {passwordError && <p className="signin-error" role="alert">{passwordError}</p>}
          {passwordMessage && <p className="signin-success" role="status">{passwordMessage}</p>}
          <button className="primary-button" type="submit" disabled={passwordSaving}>
            {passwordSaving ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}

      <nav className="dashboard-nav" aria-label="Dashboard sections">
        <a href="#profile-settings">Profile settings</a>
        <a href="#public-section-order">Arrange sections</a>
        {orderedSections.map((section) => (
          <a href={`#${getDashboardSectionId(section)}`} key={section.section_key}>{section.title}</a>
        ))}
      </nav>

      <section className="profile-card" id="profile-settings">
        <div className="profile-card-heading">
          <div>
            <p className="dashboard-section-kicker">01 / YOUR PROFILE</p>
            <h2>{profile ? 'Profile settings' : 'Create your profile'}</h2>
            <p>Shape how people see your learning journey.</p>
          </div>
          {profile && (
            <span className={`profile-status-badge${isPublic ? ' is-public' : ''}`}>
              {isPublic ? 'Public profile' : 'Private profile'}
            </span>
          )}
        </div>

        <form className="profile-form" onSubmit={saveProfile}>
          <label>
            Display name
            <input
              type="text"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value)
                setLinkCopied(false)
              }}
              maxLength={80}
              required
            />
          </label>

          <label>
            Custom profile URL (optional)
            <input
              type="text"
              value={slug}
              onChange={(event) => {
                setSlug(normalizeSlug(event.target.value))
                setLinkCopied(false)
              }}
              maxLength={30}
              pattern={"[a-z0-9\\-]{3,30}"}
            />
          </label>

          {previewSlug && (
            <div className="public-link full-width-field">
              <span className="public-link-label">Your profile URL</span>
              <div className="public-link-row">
                <a href={`${import.meta.env.BASE_URL}u/${previewSlug}`} target="_blank" rel="noopener noreferrer">
                  {window.location.origin}{import.meta.env.BASE_URL}u/{previewSlug}
                </a>
                <button type="button" className="copy-link-button" onClick={copyProfileLink} disabled={!profile || profile.slug !== previewSlug}>
                  {linkCopied ? 'Copied' : 'Copy link'}
                </button>
              </div>
              <span className={isPublic ? 'success' : 'visibility-status'}>
                {isPublic ? 'Profile is public' : 'Profile is private until you make it public and save'}
              </span>
            </div>
          )}

          <label className="full-width-field">
            Headline
            <input
              type="text"
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              maxLength={120}
            />
          </label>

          <label className="full-width-field">
            Career summary (optional)
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={500}
              rows={5}
              placeholder="A short overview of your learning path and career goals"
            />
          </label>

          <label>
            Avatar URL
            <input
              type="url"
              value={avatarUrl}
              onChange={(event) => setAvatarUrl(event.target.value)}
              placeholder="https://example.com/avatar.jpg"
            />
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
            />
            Make my public timeline visible
          </label>

          {error && <p className="error" role="alert">{error}</p>}
          {saved && <p className="success" role="status">Profile saved.</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </section>
      <ProfileSectionsManager
        profile={profile}
        sections={orderedSections}
        onSectionsChange={setProfileSections}
        onOrderChange={(sectionOrder) => {
          setProfile((current) => current ? { ...current, section_order: sectionOrder } : current)
        }}
        loadError={profileSectionsError}
      />
      {orderedSections.map((section) => {
        if (section.section_type === 'timeline') {
          return <CertificatesSection profile={profile} key={section.section_key} />
        }
        if (section.section_type === 'documents') {
          return <ProfileDocumentsSection profile={profile} key={section.section_key} />
        }
        return (
          <ProfileSectionEntries
            profile={profile}
            section={section}
            key={section.section_key}
          />
        )
      })}
    </main>
  )
}

function createEmptyCertificate() {
  return {
    title: '',
    issuer_name: '',
    description: '',
    start_date: '',
    issue_date: '',
    expiry_date: '',
    credential_id: '',
    credential_id_public: false,
    grading_system: '',
    grade_result: '',
    completion_status: '',
    verification_url: '',
    certificate_url: '',
    kind: 'certificate',
    date_display: 'month',
    is_public: false,
    documents: [],
  }
}

function addCredentialFields(certificate) {
  const credential = Array.isArray(certificate.certificate_credentials)
    ? certificate.certificate_credentials[0]
    : certificate.certificate_credentials

  return {
    ...certificate,
    credential_id: credential?.credential_id || '',
    credential_id_public: Boolean(credential?.is_public),
  }
}

function PublicProfile({ session }) {
  const { slug } = useParams()
  const [profile, setProfile] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [documents, setDocuments] = useState([])
  const [customSections, setCustomSections] = useState([])
  const [sectionEntries, setSectionEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [documentError, setDocumentError] = useState('')
  const [sectionError, setSectionError] = useState('')
  const [direction, setDirection] = useState('newest')

  useEffect(() => {
    let active = true

    async function loadPublicProfile() {
      setLoading(true)
      setError('')
      setDocumentError('')
      setSectionError('')
      setDirection('newest')
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, slug, display_name, headline, bio, avatar_url, is_public, section_order')
        .eq('slug', slug)
        .eq('is_public', true)
        .maybeSingle()

      if (!active) return
      if (profileError) {
        setError('This profile could not be loaded. Please try again later.')
        setLoading(false)
        return
      }
      if (!profileData) {
        setProfile(null)
        setCertificates([])
        setDocuments([])
        setCustomSections([])
        setSectionEntries([])
        setLoading(false)
        return
      }

      const [certificateResult, documentResult, customSectionResult] = await Promise.all([
        supabase
          .from('certificates')
          .select('id, title, issuer_name, description, start_date, issue_date, expiry_date, grading_system, grade_result, completion_status, verification_url, certificate_url, kind, date_display, certificate_credentials(credential_id, is_public), certificate_documents(id, label, url, thumbnail_url, is_public, sort_order)')
          .eq('profile_id', profileData.id)
          .eq('is_public', true)
          .order('issue_date', { ascending: false, nullsFirst: false })
          .order('start_date', { ascending: false, nullsFirst: false }),
        supabase
          .from('profile_documents')
          .select('id, title, description, url, thumbnail_url')
          .eq('profile_id', profileData.id)
          .eq('is_public', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('profile_sections')
          .select('id, title, is_public, created_at')
          .eq('profile_id', profileData.id)
          .eq('is_public', true)
          .order('created_at', { ascending: true }),
      ])

      if (!active) return
      let sectionEntryResult = await supabase
        .from('profile_section_entries')
        .select('id, profile_id, section_key, custom_section_id, title, value, issuer_name, description, url, thumbnail_url, start_date, issue_date, expiry_date, date_display, is_public, show_in_timeline, sort_order, created_at')
        .eq('profile_id', profileData.id)
        .eq('is_public', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (isMissingThumbnailColumnError(sectionEntryResult.error)) {
        sectionEntryResult = await supabase
          .from('profile_section_entries')
          .select('id, profile_id, section_key, custom_section_id, title, value, issuer_name, description, url, start_date, issue_date, expiry_date, date_display, is_public, show_in_timeline, sort_order, created_at')
          .eq('profile_id', profileData.id)
          .eq('is_public', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false })
      }

      if (!active) return
      if (certificateResult.error) {
        setError('This timeline could not be loaded. Please try again later.')
      } else {
        setProfile(profileData)
        setCertificates((certificateResult.data || []).map(addCredentialFields))
        if (documentResult.error) {
          setDocuments([])
          setDocumentError('Profile documents could not be loaded. The timeline is still available.')
        } else {
          setDocuments(documentResult.data || [])
        }
        if (customSectionResult.error || sectionEntryResult.error) {
          setSectionError('Additional profile sections could not be loaded. The timeline and documents are still available.')
          setCustomSections([])
          setSectionEntries([])
        } else {
          setCustomSections(customSectionResult.data || [])
          setSectionEntries(sectionEntryResult.data || [])
        }
      }
      setLoading(false)
    }

    loadPublicProfile()
    return () => { active = false }
  }, [slug])

  if (loading) return <LoadingScreen message="Loading the timeline…" />
  if (error) return <main className="public-status" role="alert">{error}</main>
  if (!profile) {
    return (
      <main className="public-status">
        <h1>Profile unavailable</h1>
        <p>This profile is private or does not exist.</p>
      </main>
    )
  }

  const visibleSections = getOrderedProfileSections(profile.section_order, customSections)
  const sectionsById = new Map(customSections.map((section) => [section.id, section]))
  const timelineSectionEntries = sectionEntries
    .filter((entry) => entry.show_in_timeline)
    .map((entry) => ({
      ...entry,
      id: `section-entry-${entry.id}`,
      kind: 'section_entry',
      description: entry.value || entry.description,
      certificate_url: entry.url,
      verification_url: '',
      certificate_documents: (isHttpUrl(entry.url) || isHttpUrl(entry.thumbnail_url)) ? [{
        id: `section-entry-document-${entry.id}`,
        label: entry.title,
        url: entry.url,
        thumbnail_url: entry.thumbnail_url,
        is_public: entry.is_public,
        sort_order: 0,
      }] : [],
      section_title: sectionsById.get(entry.custom_section_id)?.title
        || BUILT_IN_PROFILE_SECTIONS.find((section) => section.section_key === entry.section_key)?.title,
    }))
  const timelineEntries = [...certificates, ...timelineSectionEntries]

  return (
    <main className="public-page">
      <header className="public-profile-header">
        {isHttpUrl(profile.avatar_url) && (
          <img
            className="public-avatar"
            src={profile.avatar_url}
            alt=""
            onError={(event) => { event.currentTarget.hidden = true }}
          />
        )}
        <div>
          <h1>{profile.display_name}</h1>
          {profile.headline && <p className="public-headline">{profile.headline}</p>}
          {profile.bio && <p className="public-bio">{profile.bio}</p>}
        </div>
        {session?.user?.id === profile.id ? (
          <Link className="public-profile-signin" to="/dashboard">Home</Link>
        ) : (
          <Link className="public-profile-signin" to="/signin">Login / Create your Profile</Link>
        )}
      </header>

      {documentError && <p className="error" role="alert">{documentError}</p>}
      {sectionError && <p className="error" role="alert">{sectionError}</p>}

      {visibleSections.map((section) => {
        if (section.section_type === 'timeline') {
          return (
            <PublicTimelineSection
              key={section.section_key}
              section={section}
              entries={timelineEntries}
              direction={direction}
              setDirection={setDirection}
            />
          )
        }
        if (section.section_type === 'documents') {
          return documents.length > 0 ? (
            <PublicProfileDocumentsSection key={section.section_key} section={section} documents={documents} />
          ) : null
        }
        const entries = sectionEntries.filter((entry) => entry.section_key === section.section_key)
        if (entries.length === 0) return null
        return <PublicProfileEntriesSection key={section.section_key} section={section} entries={entries} />
      })}
    </main>
  )
}

function PublicTimelineSection({ section, entries, direction, setDirection }) {
  const orderedEntries = [...entries].sort((first, second) => compareTimelineDates(first, second, direction))
  const animationOrderById = new Map(orderedEntries.map((entry, index) => [
    entry.id,
    direction === 'newest' ? orderedEntries.length - index - 1 : index,
  ]))
  const yearGroups = orderedEntries.reduce((groups, entry) => {
    const timelineDate = getCertificateTimelineDate(entry)
    const year = timelineDate ? timelineDate.slice(0, 4) : 'Undated'
    if (!groups[year]) groups[year] = []
    groups[year].push(entry)
    return groups
  }, {})
  const orderedYearGroups = Object.entries(yearGroups).sort(([firstYear], [secondYear]) => {
    if (firstYear === 'Undated') return 1
    if (secondYear === 'Undated') return -1
    return direction === 'oldest'
      ? Number(firstYear) - Number(secondYear)
      : Number(secondYear) - Number(firstYear)
  })

  return (
    <section className="public-timeline" aria-label={section.title}>
      <div className="public-timeline-heading">
        <div>
          <h2>{section.title}</h2>
          <p>{entries.length} public {entries.length === 1 ? 'item' : 'items'}</p>
        </div>
        <div className="sort-toggle" role="group" aria-label="Timeline order">
          <button type="button" aria-pressed={direction === 'oldest'} onClick={() => setDirection('oldest')}>Oldest first</button>
          <button type="button" aria-pressed={direction === 'newest'} onClick={() => setDirection('newest')}>Newest first</button>
        </div>
      </div>

      {orderedEntries.length === 0 ? (
        <p className="public-empty">No public timeline entries yet.</p>
      ) : (
        orderedYearGroups.map(([year, yearEntries]) => (
          <section className="timeline-year-group" key={year}>
            <h3 className="timeline-year">{year}</h3>
            {yearEntries.map((entry) => {
              const documents = (entry.certificate_documents || [])
                .filter((document) => document.is_public && (isHttpUrl(document.url) || isHttpUrl(document.thumbnail_url)))
                .sort((first, second) => first.sort_order - second.sort_order)
              const hasVerificationLink = isHttpUrl(entry.verification_url)

              return (
                <article className="timeline-row" key={entry.id}>
                  <div className="timeline-date">{formatCertificateTimelineDate(entry)}</div>
                  <div className="timeline-rail" aria-hidden="true">
                    <span style={{ animationDelay: `${animationOrderById.get(entry.id) * 320}ms` }} />
                  </div>
                  <div className="timeline-card">
                    <div className="timeline-card-content">
                      <h4>{entry.title}</h4>
                      {entry.kind === 'document' && <p className="trust-label">Document</p>}
                      {entry.section_title && <p className="trust-label">{entry.section_title}</p>}
                      {entry.issuer_name && <p className="timeline-issuer">{entry.issuer_name}</p>}
                      {entry.expiry_date && (
                        <p className="timeline-expiry">
                          Expires {formatCertificateDate(entry.expiry_date, 'full')}
                        </p>
                      )}
                      {entry.description && <p className="certificate-description">{entry.description}</p>}
                      {entry.credential_id_public && entry.credential_id && (
                        <p className="credential-id">Credential ID: {entry.credential_id}</p>
                      )}
                      {(entry.grading_system || entry.grade_result) && (
                        <p className="grade-result">
                          {entry.grading_system ? `${entry.grading_system}: ` : ''}{entry.grade_result}
                        </p>
                      )}
                      {entry.completion_status && (
                        <p className="completion-status">{formatCompletionStatus(entry.completion_status)}</p>
                      )}
                      {hasVerificationLink && <p className="trust-label">Verification link provided</p>}
                      <div className="timeline-actions">
                        {hasVerificationLink && (
                          <a className="verify-button" href={entry.verification_url} target="_blank" rel="noopener noreferrer">Verify</a>
                        )}
                        {isHttpUrl(entry.certificate_url) && (
                          <a href={entry.certificate_url} target="_blank" rel="noopener noreferrer">
                            {entry.kind === 'section_entry'
                              ? 'Open link'
                              : `Open ${entry.kind === 'document' ? 'document' : 'certificate'}`}
                          </a>
                        )}
                      </div>
                    </div>
                    {documents.length > 0 && (
                      <div className="timeline-documents" aria-label="Shared certificate documents">
                        {documents.map((document, index) => (
                          <div className="timeline-document-arrival" key={document.id} style={{ animationDelay: `${index * 160}ms` }}>
                            <PublicDocument document={document} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </section>
        ))
      )}
    </section>
  )
}

function PublicProfileDocumentsSection({ section, documents }) {
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const firstGroupRef = useRef(null)
  const loopWidthRef = useRef(0)
  const offsetRef = useRef(0)
  const pauseReasonsRef = useRef({ hover: false, focus: false, pointer: false })
  const pausedRef = useRef(false)
  const dragRef = useRef(null)
  const suppressClickRef = useRef(false)
  const [loopCopies, setLoopCopies] = useState(3)
  const [displayMode, setDisplayMode] = useState('play')
  const [isDragging, setIsDragging] = useState(false)

  function setPauseReason(reason, paused) {
    pauseReasonsRef.current[reason] = paused
    pausedRef.current = Object.values(pauseReasonsRef.current).some(Boolean)
  }

  function updateTrackPosition(offset) {
    const loopWidth = loopWidthRef.current
    const track = trackRef.current
    if (!loopWidth || !track) return
    offsetRef.current = ((offset % loopWidth) + loopWidth) % loopWidth
    track.style.transform = `translate3d(${-loopWidth + offsetRef.current}px, 0, 0)`
  }

  useEffect(() => {
    if (displayMode !== 'play') return undefined

    const updateMeasurements = () => {
      const viewport = viewportRef.current
      const track = trackRef.current
      const firstGroup = firstGroupRef.current
      if (!viewport || !track || !firstGroup) return

      const trackGap = parseFloat(window.getComputedStyle(track).columnGap) || 0
      const loopWidth = firstGroup.getBoundingClientRect().width + trackGap
      if (!loopWidth) return

      loopWidthRef.current = loopWidth
      updateTrackPosition(offsetRef.current)
      const requiredCopies = Math.max(3, Math.ceil(viewport.clientWidth / loopWidth) + 2)
      setLoopCopies((current) => current === requiredCopies ? current : requiredCopies)
    }

    updateMeasurements()
    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(updateMeasurements)
    if (resizeObserver) {
      if (viewportRef.current) resizeObserver.observe(viewportRef.current)
      if (firstGroupRef.current) resizeObserver.observe(firstGroupRef.current)
    } else {
      window.addEventListener('resize', updateMeasurements)
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect()
      else window.removeEventListener('resize', updateMeasurements)
    }
  }, [documents.length, displayMode])

  useEffect(() => {
    if (displayMode !== 'play') return undefined

    let frameId
    let previousTime
    const animate = (timestamp) => {
      if (previousTime !== undefined && !pausedRef.current && document.visibilityState === 'visible') {
        const elapsed = Math.min(timestamp - previousTime, 50)
        updateTrackPosition(offsetRef.current + elapsed * 0.035)
      }
      previousTime = timestamp
      frameId = window.requestAnimationFrame(animate)
    }

    frameId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frameId)
  }, [displayMode])

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motionPreference.matches) {
      setDisplayMode('all')
    }
  }, [])

  function handlePointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragRef.current = {
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offsetRef.current,
      dragging: false,
    }
    setPauseReason('pointer', true)
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!drag) return

    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY
    if (!drag.dragging && Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) return
    if (!drag.dragging && Math.abs(deltaY) >= Math.abs(deltaX)) {
      dragRef.current = null
      setPauseReason('pointer', false)
      return
    }

    if (!drag.dragging) {
      drag.dragging = true
      setIsDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    suppressClickRef.current = true
    updateTrackPosition(drag.startOffset + deltaX)
    event.preventDefault()
  }

  function handlePointerUp(event) {
    const drag = dragRef.current
    if (!drag) return
    if (drag.dragging && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    setIsDragging(false)
    setPauseReason('pointer', false)
    if (drag.pointerType === 'touch') setPauseReason('hover', false)
    if (drag.dragging) {
      window.setTimeout(() => { suppressClickRef.current = false }, 0)
    }
  }

  function changeDisplayMode(mode) {
    pauseReasonsRef.current = { hover: false, focus: false, pointer: false }
    pausedRef.current = false
    setDisplayMode(mode)
  }

  return (
    <section className="public-profile-documents" aria-label={section.title}>
      <div className="profile-documents-heading">
        <h2>{section.title}</h2>
        <div className="document-mode-controls" role="group" aria-label="Document display mode">
          <button
            className={`document-mode-button${displayMode === 'all' ? ' is-active' : ''}`}
            type="button"
            aria-pressed={displayMode === 'all'}
            onClick={() => changeDisplayMode('all')}
          >
            All
          </button>
          <button
            className={`document-mode-button document-play-button${displayMode === 'play' ? ' is-active' : ''}`}
            type="button"
            aria-label="Play document carousel"
            title="Play document carousel"
            aria-pressed={displayMode === 'play'}
            onClick={() => changeDisplayMode('play')}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M6.5 4.5v11l9-5.5z" />
            </svg>
          </button>
        </div>
      </div>
      {displayMode === 'all' ? (
        <div className="profile-document-list profile-document-list-all">
          {documents.map((document) => <ProfileDocumentCard key={document.id} document={document} />)}
        </div>
      ) : (
        <div
          className={`profile-document-list profile-document-list-carousel${isDragging ? ' is-dragging' : ''}`}
          ref={viewportRef}
          role="region"
          aria-label={`${section.title} carousel`}
          onPointerEnter={() => setPauseReason('hover', true)}
          onPointerLeave={() => setPauseReason('hover', false)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onFocusCapture={() => setPauseReason('focus', true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setPauseReason('focus', false)
          }}
          onClickCapture={(event) => {
            if (!suppressClickRef.current) return
            event.preventDefault()
            event.stopPropagation()
            suppressClickRef.current = false
          }}
        >
          <div className="profile-document-track" ref={trackRef}>
            {Array.from({ length: loopCopies }, (_, copyIndex) => (
              <div
                className="profile-document-group"
                key={`document-group-${copyIndex}`}
                ref={copyIndex === 0 ? firstGroupRef : undefined}
                aria-hidden={copyIndex > 0}
              >
                {documents.map((document) => (
                  <ProfileDocumentCard
                    key={`${copyIndex}-${document.id}`}
                    document={document}
                    decorative={copyIndex > 0}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function ProfileDocumentCard({ document, decorative = false }) {
  return (
    <article className="profile-document">
      <PublicDocument document={document} decorative={decorative} />
      <div>
        <h3>{document.title}</h3>
        {document.description && <p>{document.description}</p>}
      </div>
    </article>
  )
}

function PublicProfileEntriesSection({ section, entries }) {
  return (
    <section className="public-profile-section" aria-label={section.title}>
      <h2>{section.title}</h2>
      <div className="public-profile-entry-list">
        {entries.map((entry) => {
          const hasPreview = isHttpUrl(entry.url) || isHttpUrl(entry.thumbnail_url)
          return (
          <article className={`public-profile-entry${hasPreview ? '' : ' no-preview'}`} key={entry.id}>
            {hasPreview && (
              <PublicDocument
                document={{
                  id: `preview-${entry.id}`,
                  label: entry.title,
                  title: entry.title,
                  url: entry.url,
                  thumbnail_url: entry.thumbnail_url,
                }}
              />
            )}
            <div>
              <h3>{entry.title}</h3>
              {entry.value && <p>{entry.value}</p>}
              {entry.issuer_name && <p className="timeline-issuer">{entry.issuer_name}</p>}
              {entry.description && <p>{entry.description}</p>}
              {(entry.start_date || entry.issue_date) && (
                <p className="certificate-meta">{formatCertificateTimelineDate(entry)}</p>
              )}
              {entry.expiry_date && (
                <p className="timeline-expiry">Expires {formatCertificateDate(entry.expiry_date, 'full')}</p>
              )}
              {isHttpUrl(entry.url) && (
                <a href={entry.url} target="_blank" rel="noopener noreferrer">
                  {section.section_type === 'personal_information' ? 'Open link' : 'View credential or details'}
                </a>
              )}
            </div>
          </article>
          )
        })}
      </div>
    </section>
  )
}

function PublicDocument({ document, decorative = false }) {
  const [imageFailed, setImageFailed] = useState(false)
  const thumbnailUrl = getDocumentThumbnail(document)
  const hasThumbnail = thumbnailUrl && !imageFailed
  const previewContent = (
    <>
      <span className="public-document-preview">
        {hasThumbnail ? (
          <img
            src={thumbnailUrl}
            alt={document.label || document.title || 'Document'}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="document-fallback" aria-hidden="true">DOC</span>
        )}
      </span>
      <span className="public-document-caption">
        <span>{document.label || document.title || 'Document'}</span>
        {isHttpUrl(document.url) && <span className="public-document-open">Open</span>}
      </span>
    </>
  )

  return isHttpUrl(document.url) ? (
    <a className="public-document" href={document.url} target="_blank" rel="noopener noreferrer" tabIndex={decorative ? -1 : undefined}>
      {previewContent}
    </a>
  ) : (
    <div className="public-document" aria-label={document.label || document.title || 'Document'}>
      {previewContent}
    </div>
  )
}

function getDocumentThumbnail(document) {
  if (isHttpUrl(document.thumbnail_url)) return document.thumbnail_url
  if (!isHttpUrl(document.url)) return ''

  try {
    const url = new URL(document.url)
    if (url.hostname === 'drive.google.com' || url.hostname === 'docs.google.com') {
      const fileId = url.pathname.match(/\/(?:file|document|spreadsheets|presentation)\/d\/([^/]+)/)?.[1]
        || url.searchParams.get('id')
      if (fileId) {
        return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800`
      }
    }

    if (/\.(png|jpe?g|webp|gif|avif)$/i.test(url.pathname)) return url.href
  } catch {
    return ''
  }

  return ''
}

function formatCertificateDate(value, display) {
  if (!value) return 'Date not provided'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return 'Date not provided'
  if (display === 'year') return date.toLocaleDateString(undefined, { year: 'numeric' })
  if (display === 'month') return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

function getCertificateTimelineDate(certificate) {
  return certificate.issue_date || certificate.start_date || ''
}

function compareTimelineDates(first, second, direction = 'newest') {
  const firstDate = getCertificateTimelineDate(first)
  const secondDate = getCertificateTimelineDate(second)
  if (!firstDate) return secondDate ? 1 : 0
  if (!secondDate) return -1
  const comparison = firstDate.localeCompare(secondDate)
  return direction === 'oldest' ? comparison : -comparison
}

function formatCertificateTimelineDate(certificate) {
  const startDate = certificate.start_date
    ? formatCertificateDate(certificate.start_date, certificate.date_display)
    : ''
  const certifiedDate = certificate.issue_date
    ? formatCertificateDate(certificate.issue_date, certificate.date_display)
    : ''

  if (startDate && certifiedDate) {
    return startDate === certifiedDate ? startDate : `${startDate} – ${certifiedDate}`
  }
  if (certifiedDate) return `Certified ${certifiedDate}`
  if (startDate) return `From ${startDate}`
  return 'Date not provided'
}

function formatCompletionStatus(status) {
  if (status === 'pursuing') return 'Pursuing'
  if (status === 'partial') return 'Partial'
  return 'Passed'
}

function getTimelineKindLabel(kind) {
  if (kind === 'milestone') return 'Milestone'
  if (kind === 'document') return 'Document'
  return 'Certificate'
}

function scrollToEditor(formElement, focusElement) {
  if (!formElement) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  formElement.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  focusElement?.focus({ preventScroll: true })
}

function ProfileSectionsManager({ profile, sections, onSectionsChange, onOrderChange, loadError }) {
  const [newSectionTitle, setNewSectionTitle] = useState('')
  const [customTitles, setCustomTitles] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const draggedSectionKey = useRef(null)

  async function persistOrder(nextSections) {
    if (!profile) return false
    setBusy(true)
    setError('')
    const sectionOrder = nextSections.map((section) => section.section_key)
    const { error: saveError } = await supabase
      .from('profiles')
      .update({ section_order: sectionOrder })
      .eq('id', profile.id)
    setBusy(false)

    if (saveError) {
      setError(saveError.message)
      return false
    }

    onOrderChange(sectionOrder)
    return true
  }

  async function moveSection(sectionKey, targetIndex) {
    const currentIndex = sections.findIndex((section) => section.section_key === sectionKey)
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= sections.length || currentIndex === targetIndex) return
    const nextSections = [...sections]
    const [section] = nextSections.splice(currentIndex, 1)
    nextSections.splice(targetIndex, 0, section)
    await persistOrder(nextSections)
  }

  async function addCustomSection(event) {
    event.preventDefault()
    setError('')
    if (!profile) {
      setError('Save your profile before adding custom sections.')
      return
    }
    if (!newSectionTitle.trim()) {
      setError('Enter a name for your custom section.')
      return
    }

    setBusy(true)
    const { data: section, error: insertError } = await supabase
      .from('profile_sections')
      .insert({ profile_id: profile.id, title: newSectionTitle.trim() })
      .select('id, title, is_public, created_at')
      .single()

    if (insertError) {
      setBusy(false)
      setError(insertError.message)
      return
    }

    const nextSections = [...sections, {
      ...section,
      section_key: `custom:${section.id}`,
      section_type: 'custom',
    }]
    const sectionOrder = nextSections.map((item) => item.section_key)
    const { error: orderError } = await supabase
      .from('profiles')
      .update({ section_order: sectionOrder })
      .eq('id', profile.id)

    if (orderError) {
      const { error: cleanupError } = await supabase
        .from('profile_sections')
        .delete()
        .eq('id', section.id)
        .eq('profile_id', profile.id)
      setBusy(false)
      setError(cleanupError
        ? `${orderError.message} The new section could not be removed: ${cleanupError.message}`
        : orderError.message)
      return
    }

    onSectionsChange((current) => [...current, section])
    onOrderChange(sectionOrder)
    setNewSectionTitle('')
    setBusy(false)
  }

  async function saveCustomSection(section, updates) {
    setError('')
    const { error: updateError } = await supabase
      .from('profile_sections')
      .update(updates)
      .eq('id', section.id)
      .eq('profile_id', profile.id)
    if (updateError) {
      setError(updateError.message)
      return
    }
    onSectionsChange((current) => current.map((item) => (
      item.id === section.id ? { ...item, ...updates } : item
    )))
    if (updates.title) {
      setCustomTitles((current) => {
        const next = { ...current }
        delete next[section.id]
        return next
      })
    }
  }

  async function deleteCustomSection(section) {
    if (!window.confirm(`Delete “${section.title}” and all its entries?`)) return
    setBusy(true)
    setError('')
    const { error: deleteError } = await supabase
      .from('profile_sections')
      .delete()
      .eq('id', section.id)
      .eq('profile_id', profile.id)

    if (deleteError) {
      setBusy(false)
      setError(deleteError.message)
      return
    }

    const nextSections = sections.filter((item) => item.id !== section.id)
    const sectionOrder = nextSections.map((item) => item.section_key)
    const { error: orderError } = await supabase
      .from('profiles')
      .update({ section_order: sectionOrder })
      .eq('id', profile.id)
    onSectionsChange((current) => current.filter((item) => item.id !== section.id))
    if (!orderError) onOrderChange(sectionOrder)
    setBusy(false)
    if (orderError) setError(`Section deleted, but its saved order could not be updated: ${orderError.message}`)
  }

  function handleDrop(event, targetKey) {
    event.preventDefault()
    const draggedKey = draggedSectionKey.current
    draggedSectionKey.current = null
    if (draggedKey && draggedKey !== targetKey) {
      const targetIndex = sections.findIndex((section) => section.section_key === targetKey)
      moveSection(draggedKey, targetIndex)
    }
  }

  return (
    <section className="certificate-section section-manager" id="public-section-order">
      <div className="section-heading">
        <div>
          <h2>Arrange public profile sections</h2>
          <p>Drag sections or use the arrow buttons. This order is used on your public profile.</p>
        </div>
      </div>

      {loadError && <p className="error" role="alert">{loadError}</p>}
      {!profile && <p className="notice">Save your profile first to arrange or add sections.</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {profile && (
        <ol className="section-order-list">
          {sections.map((section, index) => {
            const isCustom = section.section_type === 'custom'
            const currentTitle = customTitles[section.id] ?? section.title
            return (
              <li
                className="section-order-row"
                key={section.section_key}
                draggable={!busy}
                onDragStart={() => { draggedSectionKey.current = section.section_key }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, section.section_key)}
                onDragEnd={() => { draggedSectionKey.current = null }}
              >
                <span className="section-drag-handle" aria-hidden="true">⋮⋮</span>
                <div className="section-order-details">
                  {isCustom ? (
                    <>
                      <label>
                        Section name
                        <input
                          type="text"
                          value={currentTitle}
                          maxLength={80}
                          onChange={(event) => setCustomTitles((current) => ({
                            ...current,
                            [section.id]: event.target.value,
                          }))}
                          disabled={busy}
                        />
                      </label>
                      <label className="checkbox-label section-public-toggle">
                        <input
                          type="checkbox"
                          checked={section.is_public}
                          onChange={(event) => saveCustomSection(section, { is_public: event.target.checked })}
                          disabled={busy}
                        />
                        Show this section on my public profile
                      </label>
                    </>
                  ) : (
                    <>
                      <strong>{section.title}</strong>
                      <span className="section-order-hint">Visibility is controlled by its entries.</span>
                    </>
                  )}
                </div>
                <div className="section-order-actions">
                  <button
                    type="button"
                    className="secondary-small-button"
                    aria-label={`Move ${section.title} up`}
                    onClick={() => moveSection(section.section_key, index - 1)}
                    disabled={busy || index === 0}
                  >↑</button>
                  <button
                    type="button"
                    className="secondary-small-button"
                    aria-label={`Move ${section.title} down`}
                    onClick={() => moveSection(section.section_key, index + 1)}
                    disabled={busy || index === sections.length - 1}
                  >↓</button>
                  {isCustom && (
                    <>
                      <button
                        type="button"
                        className="primary-button"
                        disabled={busy || !currentTitle.trim() || currentTitle.trim() === section.title}
                        onClick={() => saveCustomSection(section, { title: currentTitle.trim() })}
                      >Save name</button>
                      <button
                        type="button"
                        className="secondary-small-button danger-button"
                        disabled={busy}
                        onClick={() => deleteCustomSection(section)}
                      >Delete</button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {profile && (
        <form className="add-custom-section-form" onSubmit={addCustomSection}>
          <label>
            Add a custom section
            <input
              type="text"
              value={newSectionTitle}
              onChange={(event) => setNewSectionTitle(event.target.value)}
              placeholder="For example, Volunteer Work"
              maxLength={80}
              required
              disabled={busy}
            />
          </label>
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? 'Saving…' : 'Add section'}
          </button>
        </form>
      )}
    </section>
  )
}

function createEmptyProfileSectionEntry() {
  return {
    title: '',
    value: '',
    issuer_name: '',
    description: '',
    url: '',
    thumbnail_url: '',
    start_date: '',
    issue_date: '',
    expiry_date: '',
    date_display: 'month',
    is_public: false,
    show_in_timeline: false,
  }
}

function ProfileSectionEntries({ profile, section }) {
  const [entries, setEntries] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(createEmptyProfileSectionEntry)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const formRef = useRef(null)
  const titleInputRef = useRef(null)
  const isPersonalInformation = section.section_type === 'personal_information'

  async function loadEntries() {
    if (!profile) {
      setLoadingList(false)
      return
    }
    setLoadingList(true)
    setListError('')
    let { data, error: loadError } = await supabase
      .from('profile_section_entries')
      .select('id, title, value, issuer_name, description, url, thumbnail_url, start_date, issue_date, expiry_date, date_display, is_public, show_in_timeline, sort_order, created_at')
      .eq('profile_id', profile.id)
      .eq('section_key', section.section_key)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (isMissingThumbnailColumnError(loadError)) {
      const fallback = await supabase
        .from('profile_section_entries')
        .select('id, title, value, issuer_name, description, url, start_date, issue_date, expiry_date, date_display, is_public, show_in_timeline, sort_order, created_at')
        .eq('profile_id', profile.id)
        .eq('section_key', section.section_key)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })
      data = fallback.data
      loadError = fallback.error
    }
    setLoadingList(false)
    if (loadError) {
      setListError(loadError.message)
      return
    }
    setEntries(data || [])
  }

  useEffect(() => {
    loadEntries()
  }, [profile?.id, section.section_key])

  useEffect(() => {
    if (formOpen) scrollToEditor(formRef.current, titleInputRef.current)
  }, [formOpen, editingId])

  function startNewEntry() {
    setEditingId(null)
    setForm(createEmptyProfileSectionEntry())
    setError('')
    setFormOpen(true)
  }

  function editEntry(entry) {
    setEditingId(entry.id)
    setForm({
      ...createEmptyProfileSectionEntry(),
      ...entry,
      value: entry.value || '',
      issuer_name: entry.issuer_name || '',
      description: entry.description || '',
      url: entry.url || '',
      start_date: entry.start_date || '',
      issue_date: entry.issue_date || '',
      expiry_date: entry.expiry_date || '',
    })
    setError('')
    setFormOpen(true)
  }

  async function saveEntry(event) {
    event.preventDefault()
    setError('')
    if (!profile) {
      setError('Save your profile before adding section entries.')
      return
    }
    if (!form.title.trim()) {
      setError(isPersonalInformation ? 'Information label is required.' : 'Entry title is required.')
      return
    }
    if (isPersonalInformation && !form.value.trim()) {
      setError('Enter the information for this label.')
      return
    }
    if (
      (form.url.trim() && !isHttpUrl(form.url.trim()))
      || (form.thumbnail_url.trim() && !isHttpUrl(form.thumbnail_url.trim()))
    ) {
      setError('Links must start with http:// or https://.')
      return
    }

    setSaving(true)
    const entryData = {
      profile_id: profile.id,
      section_key: section.section_key,
      custom_section_id: section.section_type === 'custom' ? section.id : null,
      title: form.title.trim(),
      value: isPersonalInformation ? form.value.trim() : null,
      issuer_name: isPersonalInformation ? null : form.issuer_name.trim() || null,
      description: isPersonalInformation ? null : form.description.trim() || null,
      url: form.url.trim() || null,
      thumbnail_url: form.thumbnail_url.trim() || null,
      start_date: isPersonalInformation ? null : form.start_date || null,
      issue_date: form.issue_date || null,
      expiry_date: isPersonalInformation ? null : form.expiry_date || null,
      date_display: form.date_display,
      is_public: form.is_public,
      show_in_timeline: form.show_in_timeline,
    }
    let result = editingId
      ? await supabase.from('profile_section_entries').update(entryData).eq('id', editingId).eq('profile_id', profile.id)
      : await supabase.from('profile_section_entries').insert(entryData)
    if (isMissingThumbnailColumnError(result.error)) {
      const { thumbnail_url, ...entryDataWithoutPreview } = entryData
      result = editingId
        ? await supabase.from('profile_section_entries').update(entryDataWithoutPreview).eq('id', editingId).eq('profile_id', profile.id)
        : await supabase.from('profile_section_entries').insert(entryDataWithoutPreview)
    }
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setFormOpen(false)
    setEditingId(null)
    setForm(createEmptyProfileSectionEntry())
    await loadEntries()
  }

  async function deleteEntry(entry) {
    if (!window.confirm(`Delete “${entry.title}” from ${section.title}?`)) return
    const { error: deleteError } = await supabase
      .from('profile_section_entries')
      .delete()
      .eq('id', entry.id)
      .eq('profile_id', profile.id)
    if (deleteError) {
      setListError(deleteError.message)
      return
    }
    if (editingId === entry.id) {
      setEditingId(null)
      setForm(createEmptyProfileSectionEntry())
      setFormOpen(false)
    }
    await loadEntries()
  }

  const addButtonText = isPersonalInformation
    ? 'Add information'
    : section.section_type === 'professional_certifications'
      ? 'Add professional certification'
      : section.section_type === 'other_certifications'
        ? 'Add other certification'
        : 'Add item'

  return (
    <section className="certificate-section" id={getDashboardSectionId(section)}>
      <div className="section-heading">
        <div>
          <h2>{section.title}</h2>
          <p>
            {isPersonalInformation
              ? 'Add profile information separately from your learning timeline.'
              : 'Manage these entries separately, and choose individually whether to include each one in your learning timeline.'}
          </p>
        </div>
        {!formOpen && profile && (
          <button type="button" className="primary-button" onClick={startNewEntry}>{addButtonText}</button>
        )}
      </div>

      {!profile && <p className="notice">Save your profile first to add entries here.</p>}
      {listError && <p className="error" role="alert">{listError}</p>}
      {loadingList ? (
        <p className="notice">Loading entries…</p>
      ) : entries.length > 0 ? (
        <div className="certificate-list">
          {entries.map((entry) => (
            <article className="certificate-row" key={entry.id}>
              <div className="certificate-row-content">
                <h3>{entry.title}</h3>
                {isPersonalInformation ? (
                  <p className="certificate-meta">{entry.value}</p>
                ) : (
                  <>
                    {entry.issuer_name && <p className="certificate-meta">{entry.issuer_name}</p>}
                    {entry.description && <p className="certificate-meta">{entry.description}</p>}
                    {(entry.start_date || entry.issue_date) && (
                      <p className="certificate-meta">{formatCertificateTimelineDate(entry)}</p>
                    )}
                    {entry.expiry_date && (
                      <p className="certificate-meta">Expires {formatCertificateDate(entry.expiry_date, 'full')}</p>
                    )}
                  </>
                )}
                <p className="visibility-status">
                  {entry.is_public ? 'Public' : 'Private'}
                  {entry.show_in_timeline ? ' · Included in timeline' : ''}
                </p>
                {isHttpUrl(entry.url) && (
                  <div className="certificate-links">
                    {isHttpUrl(entry.thumbnail_url) ? (
                      <div className="document-preview">
                        <img
                          src={entry.thumbnail_url}
                          alt={entry.title}
                          loading="lazy"
                          onError={(event) => { event.currentTarget.hidden = true }}
                        />
                        <a href={entry.url} target="_blank" rel="noopener noreferrer">Open preview</a>
                      </div>
                    ) : (
                      <a href={entry.url} target="_blank" rel="noopener noreferrer">Open link</a>
                    )}
                  </div>
                )}
              </div>
              <div className="row-actions">
                <button type="button" className="text-button" onClick={() => editEntry(entry)}>Edit</button>
                <button type="button" className="text-button danger-button" onClick={() => deleteEntry(entry)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !formOpen && <p className="empty-state">No entries in this section yet.</p>
      )}

      {formOpen && (
        <form className="certificate-form" ref={formRef} onSubmit={saveEntry}>
          <h3>{editingId ? `Edit ${isPersonalInformation ? 'information' : 'entry'}` : addButtonText}</h3>
          <div className="form-grid">
            <label>
              {isPersonalInformation ? 'Label' : 'Title'}
              <input
                ref={titleInputRef}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                maxLength={160}
                required
              />
            </label>
            {isPersonalInformation ? (
              <label className="full-width-field">
                Information
                <textarea
                  value={form.value}
                  onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))}
                  maxLength={2000}
                  rows={3}
                  required
                />
              </label>
            ) : (
              <>
                <label>
                  Issuer or organization (optional)
                  <input
                    value={form.issuer_name}
                    onChange={(event) => setForm((current) => ({ ...current, issuer_name: event.target.value }))}
                    maxLength={160}
                  />
                </label>
                <label className="full-width-field">
                  Description (optional)
                  <textarea
                    value={form.description}
                    onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                    maxLength={2000}
                    rows={3}
                  />
                </label>
                {!isPersonalInformation && (
                  <>
                    <label>
                      From date (optional)
                      <input type="date" value={form.start_date} onChange={(event) => setForm((current) => ({ ...current, start_date: event.target.value }))} />
                    </label>
                    <label>
                      Certified / to date (optional)
                      <input type="date" value={form.issue_date} onChange={(event) => setForm((current) => ({ ...current, issue_date: event.target.value }))} />
                    </label>
                    <label>
                      Expiry date (optional)
                      <input type="date" value={form.expiry_date} onChange={(event) => setForm((current) => ({ ...current, expiry_date: event.target.value }))} />
                    </label>
                  </>
                )}
              </>
            )}
            {isPersonalInformation && (
              <label>
                Date (optional)
                <input type="date" value={form.issue_date} onChange={(event) => setForm((current) => ({ ...current, issue_date: event.target.value }))} />
              </label>
            )}
            <label>
              {section.section_type === 'professional_certifications'
                ? 'Certificate or document URL (optional)'
                : section.section_type === 'other_certifications'
                  ? 'Certification or document URL (optional)'
                  : 'Link (optional)'}
              <input
                type="url"
                value={form.url}
                onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                placeholder="https://..."
              />
            </label>
            <label>
              Preview image URL (optional)
              <input
                type="url"
                value={form.thumbnail_url}
                onChange={(event) => setForm((current) => ({ ...current, thumbnail_url: event.target.value }))}
                placeholder="https://.../certificate-preview.jpg"
              />
            </label>
            <label>
              Timeline date display
              <select value={form.date_display} onChange={(event) => setForm((current) => ({ ...current, date_display: event.target.value }))}>
                <option value="full">Full date</option>
                <option value="month">Month and year</option>
                <option value="year">Year only</option>
              </select>
            </label>
          </div>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.is_public} onChange={(event) => setForm((current) => ({ ...current, is_public: event.target.checked }))} />
            Show this item on my public profile
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.show_in_timeline} onChange={(event) => setForm((current) => ({ ...current, show_in_timeline: event.target.checked }))} />
            Also include this item in my learning timeline
          </label>
          <p className="privacy-warning">New items are private by default. Timeline entries are public only when both options are enabled.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save entry'}</button>
            <button
              type="button"
              className="secondary-small-button"
              disabled={saving}
              onClick={() => { setEditingId(null); setForm(createEmptyProfileSectionEntry()); setFormOpen(false); setError('') }}
            >Cancel</button>
          </div>
        </form>
      )}
    </section>
  )
}

function CertificatesSection({ profile }) {
  const [certificates, setCertificates] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(createEmptyCertificate)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const formRef = useRef(null)
  const titleInputRef = useRef(null)

  async function loadCertificates() {
    if (!profile) {
      setLoadingList(false)
      return
    }

    setLoadingList(true)
    setListError('')
    const { data, error: loadError } = await supabase
      .from('certificates')
      .select('id, title, issuer_name, description, start_date, issue_date, expiry_date, grading_system, grade_result, completion_status, verification_url, certificate_url, kind, is_public, date_display, certificate_credentials(credential_id, is_public), certificate_documents(id, label, url, thumbnail_url, is_public, sort_order)')
      .eq('profile_id', profile.id)
      .order('issue_date', { ascending: false, nullsFirst: false })
      .order('start_date', { ascending: false, nullsFirst: false })

    setLoadingList(false)
    if (loadError) {
      setListError(loadError.message)
      return
    }

    setCertificates((data || []).map(addCredentialFields).sort(compareTimelineDates))
  }

  useEffect(() => {
    loadCertificates()
  }, [profile?.id])

  useEffect(() => {
    if (formOpen) scrollToEditor(formRef.current, titleInputRef.current)
  }, [formOpen, editingId])

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function updateDocument(index, field, value) {
    setForm((current) => ({
      ...current,
      documents: current.documents.map((document, documentIndex) => (
        documentIndex === index ? { ...document, [field]: value } : document
      )),
    }))
  }

  function startNewCertificate() {
    setEditingId(null)
    setForm(createEmptyCertificate())
    setFormOpen(true)
    setError('')
  }

  function editCertificate(certificate) {
    setEditingId(certificate.id)
    setFormOpen(true)
    setForm({
      ...certificate,
      credential_id_public: Boolean(certificate.credential_id_public),
      start_date: certificate.start_date || '',
      issue_date: certificate.issue_date || '',
      expiry_date: certificate.expiry_date || '',
      description: certificate.description || '',
      completion_status: certificate.completion_status || '',
      documents: (certificate.certificate_documents || [])
        .sort((first, second) => first.sort_order - second.sort_order)
        .map((document) => ({
          ...document,
          label: document.label || '',
          url: document.url || '',
          thumbnail_url: document.thumbnail_url || '',
        })),
    })
    setError('')
  }

  async function saveCertificate(event) {
    event.preventDefault()
    setError('')

    if (!profile) {
      setError('Save your profile before adding certificates.')
      return
    }

    if (!form.title.trim()) {
      setError('Certificate title is required.')
      return
    }

    const urls = [form.verification_url, form.certificate_url]
      .concat(form.documents.flatMap((document) => [document.url, document.thumbnail_url]))
      .filter(Boolean)

    if (urls.some((url) => !isHttpUrl(url))) {
      setError('Links must start with http:// or https://.')
      return
    }

    if (form.documents.some((document) => (
      ((document.label || '').trim() || (document.thumbnail_url || '').trim())
      && !(document.url || '').trim()
    ))) {
      setError('Add a document URL or remove the unfinished document row.')
      return
    }

    setSaving(true)
    const verificationUrl = (form.verification_url || '').trim()
    const certificateUrl = (form.certificate_url || '').trim()
    const credentialId = (form.credential_id || '').trim()
    const certificateData = {
      profile_id: profile.id,
      title: form.title.trim(),
      issuer_name: (form.issuer_name || '').trim() || null,
      description: (form.description || '').trim() || null,
      start_date: form.start_date || null,
      issue_date: form.issue_date || null,
      expiry_date: form.expiry_date || null,
      verification_url: verificationUrl || null,
      certificate_url: certificateUrl || null,
      grading_system: (form.grading_system || '').trim() || null,
      grade_result: (form.grade_result || '').trim() || null,
      completion_status: (form.completion_status || '').trim() || null,
      trust_level: verificationUrl ? 'link_provided' : 'self_reported',
      kind: form.kind,
      is_public: form.is_public,
      date_display: form.date_display,
    }

    const result = editingId
      ? await supabase.from('certificates').update(certificateData).eq('id', editingId).eq('profile_id', profile.id).select('id').single()
      : await supabase.from('certificates').insert(certificateData).select('id').single()

    if (result.error) {
      setSaving(false)
      setError(result.error.message)
      return
    }

    const certificateId = result.data.id
    const credentialResult = credentialId
      ? await supabase.from('certificate_credentials').upsert({
        certificate_id: certificateId,
        credential_id: credentialId,
        is_public: Boolean(form.credential_id_public),
      }, { onConflict: 'certificate_id' })
      : await supabase.from('certificate_credentials').delete().eq('certificate_id', certificateId)

    if (credentialResult.error) {
      setSaving(false)
      setError(credentialResult.error.message)
      await loadCertificates()
      return
    }

    const documentsToSave = form.documents.filter((document) => (document.url || '').trim())
    const oldCertificate = certificates.find((certificate) => certificate.id === certificateId)
    const keptDocumentIds = new Set(documentsToSave.map((document) => document.id).filter(Boolean))

    for (const oldDocument of oldCertificate?.certificate_documents || []) {
      if (!keptDocumentIds.has(oldDocument.id)) {
        const { error: deleteError } = await supabase
          .from('certificate_documents')
          .delete()
          .eq('id', oldDocument.id)
          .eq('certificate_id', certificateId)

        if (deleteError) {
          setSaving(false)
          setError(deleteError.message)
          await loadCertificates()
          return
        }
      }
    }

    for (const [index, document] of documentsToSave.entries()) {
      const documentData = {
        certificate_id: certificateId,
        label: (document.label || '').trim() || 'Document',
        url: (document.url || '').trim(),
        thumbnail_url: (document.thumbnail_url || '').trim() || null,
        is_public: document.is_public,
        sort_order: index,
      }

      const documentResult = document.id
        ? await supabase.from('certificate_documents').update(documentData).eq('id', document.id).eq('certificate_id', certificateId)
        : await supabase.from('certificate_documents').insert(documentData)

      if (documentResult.error) {
        setSaving(false)
        setError(documentResult.error.message)
        await loadCertificates()
        return
      }
    }

    setSaving(false)
    setEditingId(null)
    setForm(createEmptyCertificate())
    setFormOpen(false)
    await loadCertificates()
  }

  async function deleteCertificate(certificate) {
    if (!window.confirm(`Delete “${certificate.title}” and its document links?`)) return

    const { error: deleteError } = await supabase
      .from('certificates')
      .delete()
      .eq('id', certificate.id)
      .eq('profile_id', profile.id)

    if (deleteError) {
      setListError(deleteError.message)
      return
    }

    if (editingId === certificate.id) {
      setEditingId(null)
      setForm(createEmptyCertificate())
      setFormOpen(false)
    }
    await loadCertificates()
  }

  return (
    <section className="certificate-section" id="timeline">
      <div className="section-heading">
        <div>
          <h2>Timeline entries</h2>
          <p>Add certificates, milestones, or documents by linking to the original record.</p>
        </div>
        {!formOpen && profile && (
          <button type="button" className="primary-button" onClick={startNewCertificate}>
            Add entry
          </button>
        )}
      </div>

      {!profile && <p className="notice">Save your profile first to start adding certificates.</p>}
      {listError && <p className="error" role="alert">{listError}</p>}

      {loadingList ? (
        <p className="notice">Loading certificates…</p>
      ) : certificates.length > 0 ? (
        <div className="certificate-list">
          {certificates.map((certificate) => (
            <article className="certificate-row" key={certificate.id}>
              <div className="certificate-row-content">
                <h3>{certificate.title}</h3>
                <p className="certificate-meta">
                  {[
                    certificate.issuer_name,
                    getCertificateTimelineDate(certificate) ? formatCertificateTimelineDate(certificate) : '',
                    certificate.expiry_date
                      ? `Expires ${formatCertificateDate(certificate.expiry_date, 'full')}`
                      : '',
                    getTimelineKindLabel(certificate.kind),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="visibility-status">{certificate.is_public ? 'Public' : 'Private'}</p>
                <div className="certificate-links">
                  {certificate.verification_url && (
                    <a href={certificate.verification_url} target="_blank" rel="noopener noreferrer">Verification link</a>
                  )}
                  {certificate.certificate_url && (
                    <a href={certificate.certificate_url} target="_blank" rel="noopener noreferrer">
                      {certificate.kind === 'document' ? 'Document link' : 'Certificate link'}
                    </a>
                  )}
                  {(certificate.certificate_documents || []).map((document) => (
                    <div className="document-preview" key={document.id}>
                      {document.thumbnail_url && (
                        <img
                          src={document.thumbnail_url}
                          alt={document.label || certificate.title}
                          loading="lazy"
                          onError={(event) => { event.currentTarget.hidden = true }}
                        />
                      )}
                      <a href={document.url} target="_blank" rel="noopener noreferrer">
                        Open {document.label || 'document'}{document.is_public ? ' · public' : ' · private'}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
              <div className="row-actions">
                <button type="button" className="text-button" onClick={() => editCertificate(certificate)}>Edit</button>
                <button type="button" className="text-button danger-button" onClick={() => deleteCertificate(certificate)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !formOpen && <p className="empty-state">No timeline entries yet. Add one to start your learning story.</p>
      )}

      {formOpen && (
        <form className="certificate-form" ref={formRef} onSubmit={saveCertificate}>
          <h3>{editingId ? 'Edit timeline entry' : 'Add a timeline entry'}</h3>
          <div className="form-grid">
            <label>
              Title
              <input ref={titleInputRef} value={form.title} onChange={(event) => updateForm('title', event.target.value)} maxLength={160} required />
            </label>
            <label>
              Issuer or organization
              <input value={form.issuer_name || ''} onChange={(event) => updateForm('issuer_name', event.target.value)} maxLength={120} />
            </label>
            <label className="full-width-field">
              Details (optional)
              <textarea
                value={form.description || ''}
                onChange={(event) => updateForm('description', event.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Add context about what you learned or what this certificate represents"
              />
            </label>
            <label>
              From date (optional)
              <input type="date" value={form.start_date || ''} onChange={(event) => updateForm('start_date', event.target.value)} />
            </label>
            <label>
              To date / certified date (optional)
              <input type="date" value={form.issue_date || ''} onChange={(event) => updateForm('issue_date', event.target.value)} />
            </label>
            <label>
              Expiry date (optional)
              <input type="date" value={form.expiry_date || ''} onChange={(event) => updateForm('expiry_date', event.target.value)} />
            </label>
            <label>
              Credential ID
              <input value={form.credential_id || ''} onChange={(event) => updateForm('credential_id', event.target.value)} maxLength={120} />
            </label>
            <label className="checkbox-label full-width-field credential-visibility">
              <input
                type="checkbox"
                checked={Boolean(form.credential_id_public)}
                disabled={!form.credential_id.trim()}
                onChange={(event) => updateForm('credential_id_public', event.target.checked)}
              />
              Show Credential ID on my public profile
            </label>
            <label>
              Grading system or scale (optional)
              <input
                value={form.grading_system || ''}
                onChange={(event) => updateForm('grading_system', event.target.value)}
                maxLength={80}
                placeholder="GPA (4.0 scale), percentage, letter grade..."
              />
            </label>
            <label>
              Grade / marks (optional)
              <input
                value={form.grade_result || ''}
                onChange={(event) => updateForm('grade_result', event.target.value)}
                maxLength={80}
                placeholder="3.8 / 4.0, 86%, B+..."
              />
            </label>
            <label>
              Status
              <select value={form.completion_status || ''} onChange={(event) => updateForm('completion_status', event.target.value)}>
                <option value="">No status</option>
                <option value="passed">Passed</option>
                <option value="pursuing">Pursuing</option>
                <option value="partial">Partial</option>
              </select>
            </label>
            <label>
              Entry type
              <select value={form.kind} onChange={(event) => updateForm('kind', event.target.value)}>
                <option value="certificate">Certificate</option>
                <option value="milestone">Milestone</option>
                <option value="document">Document</option>
              </select>
            </label>
            <label>
              Date display
              <select value={form.date_display} onChange={(event) => updateForm('date_display', event.target.value)}>
                <option value="full">Full date</option>
                <option value="month">Month and year</option>
                <option value="year">Year only</option>
              </select>
            </label>
            <label>
              Verification URL (optional)
              <input type="url" value={form.verification_url || ''} onChange={(event) => updateForm('verification_url', event.target.value)} placeholder="https://issuer.example/verify" />
            </label>
            <label className="full-width-field">
              {form.kind === 'document' ? 'Document URL (optional)' : 'Certificate URL (optional)'}
              <input type="url" value={form.certificate_url || ''} onChange={(event) => updateForm('certificate_url', event.target.value)} placeholder={form.kind === 'document' ? 'https://drive.example.com/your-document' : 'https://drive.example.com/your-certificate'} />
            </label>
          </div>

          <label className="checkbox-label">
            <input type="checkbox" checked={form.is_public} onChange={(event) => updateForm('is_public', event.target.checked)} />
            Show this item on my public profile
          </label>

          <div className="document-editor">
            <div className="section-heading document-heading">
              <div>
                <h4>Documents</h4>
                <p>Optional links to files hosted elsewhere. Each document starts private.</p>
              </div>
              <button
                type="button"
                className="secondary-small-button"
                onClick={() => setForm((current) => ({ ...current, documents: [...current.documents, { label: '', url: '', thumbnail_url: '', is_public: false }] }))}
              >
                Add document
              </button>
            </div>
            {form.documents.map((document, index) => (
              <div className="document-fields" key={document.id || `new-${index}`}>
                <label>
                  Label
                  <input value={document.label || ''} onChange={(event) => updateDocument(index, 'label', event.target.value)} placeholder="Certificate image" />
                </label>
                <label>
                  Document URL
                  <input type="url" value={document.url || ''} onChange={(event) => updateDocument(index, 'url', event.target.value)} placeholder="https://..." />
                </label>
                <label>
                  Thumbnail URL (optional)
                  <input type="url" value={document.thumbnail_url || ''} onChange={(event) => updateDocument(index, 'thumbnail_url', event.target.value)} placeholder="https://..." />
                </label>
                <label className="checkbox-label document-visibility">
                  <input type="checkbox" checked={Boolean(document.is_public)} onChange={(event) => updateDocument(index, 'is_public', event.target.checked)} />
                  Public
                </label>
                <button type="button" className="text-button danger-button remove-document" onClick={() => setForm((current) => ({ ...current, documents: current.documents.filter((_, documentIndex) => documentIndex !== index) }))}>
                  Remove
                </button>
              </div>
            ))}
            <p className="privacy-warning">Keep birth certificates and ID documents private. Do not share links to identity documents publicly.</p>
          </div>

          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save entry'}</button>
            <button type="button" className="secondary-small-button" disabled={saving} onClick={() => { setEditingId(null); setForm(createEmptyCertificate()); setFormOpen(false); setError('') }}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  )
}

function ProfileDocumentsSection({ profile }) {
  const [documents, setDocuments] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(createEmptyProfileDocument)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const formRef = useRef(null)
  const titleInputRef = useRef(null)

  async function loadDocuments() {
    if (!profile) {
      setLoadingList(false)
      return
    }

    setLoadingList(true)
    setListError('')
    const { data, error: loadError } = await supabase
      .from('profile_documents')
      .select('id, title, description, url, thumbnail_url, is_public, created_at')
      .eq('profile_id', profile.id)
      .order('created_at', { ascending: false })

    setLoadingList(false)
    if (loadError) {
      setListError(loadError.message)
      return
    }
    setDocuments(data || [])
  }

  useEffect(() => {
    loadDocuments()
  }, [profile?.id])

  useEffect(() => {
    if (formOpen) scrollToEditor(formRef.current, titleInputRef.current)
  }, [formOpen, editingId])

  function startNewDocument() {
    setEditingId(null)
    setForm(createEmptyProfileDocument())
    setError('')
    setFormOpen(true)
  }

  async function saveDocument(event) {
    event.preventDefault()
    setError('')
    if (!profile) {
      setError('Save your profile before adding documents.')
      return
    }
    if (!form.title.trim()) {
      setError('Document title is required.')
      return
    }
    if (!isHttpUrl(form.url.trim()) || (form.thumbnail_url.trim() && !isHttpUrl(form.thumbnail_url.trim()))) {
      setError('Document and thumbnail links must start with http:// or https://.')
      return
    }

    setSaving(true)
    const documentData = {
      profile_id: profile.id,
      title: form.title.trim(),
      description: form.description.trim() || null,
      url: form.url.trim(),
      thumbnail_url: form.thumbnail_url.trim() || null,
      is_public: form.is_public,
    }
    const result = editingId
      ? await supabase.from('profile_documents').update(documentData).eq('id', editingId).eq('profile_id', profile.id)
      : await supabase.from('profile_documents').insert(documentData)
    setSaving(false)

    if (result.error) {
      setError(result.error.message)
      return
    }
    setFormOpen(false)
    setEditingId(null)
    setForm(createEmptyProfileDocument())
    await loadDocuments()
  }

  async function deleteDocument(document) {
    if (!window.confirm(`Delete “${document.title}” from your profile?`)) return

    const { error: deleteError } = await supabase
      .from('profile_documents')
      .delete()
      .eq('id', document.id)
      .eq('profile_id', profile.id)
    if (deleteError) {
      setListError(deleteError.message)
      return
    }
    await loadDocuments()
  }

  return (
    <section className="certificate-section" id="profile-documents">
      <div className="section-heading">
        <div>
          <h2>Profile documents</h2>
          <p>Add documents directly to your profile, separate from certificates. Link to files hosted elsewhere.</p>
        </div>
        {!formOpen && profile && (
          <button type="button" className="primary-button" onClick={startNewDocument}>Add document</button>
        )}
      </div>

      {!profile && <p className="notice">Save your profile first to start adding documents.</p>}
      {listError && <p className="error" role="alert">{listError}</p>}
      {loadingList ? (
        <p className="notice">Loading documents…</p>
      ) : documents.length > 0 ? (
        <div className="certificate-list">
          {documents.map((document) => (
            <article className="certificate-row" key={document.id}>
              <div className="certificate-row-content">
                <h3>{document.title}</h3>
                {document.description && <p className="certificate-meta">{document.description}</p>}
                <p className="visibility-status">{document.is_public ? 'Public' : 'Private'}</p>
                <div className="certificate-links">
                  <a href={document.url} target="_blank" rel="noopener noreferrer">Open document</a>
                </div>
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setEditingId(document.id)
                    setForm({
                      title: document.title,
                      description: document.description || '',
                      url: document.url,
                      thumbnail_url: document.thumbnail_url || '',
                      is_public: document.is_public,
                    })
                    setError('')
                    setFormOpen(true)
                  }}
                >
                  Edit
                </button>
                <button type="button" className="text-button danger-button" onClick={() => deleteDocument(document)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !formOpen && <p className="empty-state">No profile documents yet.</p>
      )}

      {formOpen && (
        <form className="certificate-form" ref={formRef} onSubmit={saveDocument}>
          <h3>{editingId ? 'Edit profile document' : 'Add a profile document'}</h3>
          <div className="form-grid">
            <label>
              Title
              <input ref={titleInputRef} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} maxLength={160} required />
            </label>
            <label>
              Document URL
              <input type="url" value={form.url} onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))} placeholder="https://..." required />
            </label>
            <label className="full-width-field">
              Description (optional)
              <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength={2000} rows={3} />
            </label>
            <label>
              Thumbnail URL (optional)
              <input type="url" value={form.thumbnail_url} onChange={(event) => setForm((current) => ({ ...current, thumbnail_url: event.target.value }))} placeholder="https://..." />
            </label>
          </div>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.is_public} onChange={(event) => setForm((current) => ({ ...current, is_public: event.target.checked }))} />
            Show this document on my public profile
          </label>
          <p className="privacy-warning">Documents are private by default. Keep identity documents private and only make a document public if its link is safe to share.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save document'}</button>
            <button type="button" className="secondary-small-button" disabled={saving} onClick={() => { setEditingId(null); setForm(createEmptyProfileDocument()); setFormOpen(false); setError('') }}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  )
}

function createEmptyProfileDocument() {
  return { title: '', description: '', url: '', thumbnail_url: '', is_public: false }
}

function isHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'SIGNED_IN' && window.location.pathname === `${import.meta.env.BASE_URL}signin`) {
        navigate('/dashboard', { replace: true })
      }
    })

    return () => listener.subscription.unsubscribe()
  }, [navigate])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/signin', { replace: true })
  }

  if (session === undefined) return <LoadingScreen message="Getting things ready…" />

  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute session={session}>
            <Dashboard session={session} onSignOut={signOut} />
          </ProtectedRoute>
        }
      />
      <Route path="/u/:slug" element={<PublicProfile session={session} />} />
      <Route path="*" element={<Navigate to={session ? '/dashboard' : '/signin'} replace />} />
    </Routes>
  )
}
