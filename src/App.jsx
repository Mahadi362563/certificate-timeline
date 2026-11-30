import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { supabase } from './supabaseClient'

function SignIn() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function signInWithGoogle() {
    setLoading(true)
    setError('')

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
            <button className="signin-google-button" type="button" onClick={signInWithGoogle} disabled={loading}>
              <span className="signin-google-mark" aria-hidden="true">G</span>
              <span>{loading ? 'Opening Google…' : 'Continue with Google'}</span>
              <span className="signin-button-arrow" aria-hidden="true">→</span>
            </button>
            <p className="signin-secure-note">Secure sign-in with Google <span aria-hidden="true">·</span> No extra password to create</p>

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
  if (session === undefined) return <main className="status-page">Loading…</main>
  return children
}

function Dashboard({ session, onSignOut }) {
  const [profile, setProfile] = useState(undefined)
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

  useEffect(() => {
    async function loadProfile() {
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select('id, slug, display_name, headline, bio, avatar_url, is_public')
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

  async function copyProfileLink() {
    if (!profile || profile.slug !== previewSlug) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${import.meta.env.BASE_URL}u/${previewSlug}`)
      setLinkCopied(true)
    } catch {
      setError('Copy was blocked by the browser. Select the profile URL and copy it manually.')
    }
  }

  if (profile === undefined) {
    return <main className="status-page">Loading your profile…</main>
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
          <button type="button" className="secondary-button" onClick={onSignOut}>Sign out</button>
        </div>
      </header>

      <nav className="dashboard-nav" aria-label="Dashboard sections">
        <a href="#profile-settings">Profile settings</a>
        <a href="#timeline">Timeline</a>
        <a href="#profile-documents">Profile documents</a>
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
      <CertificatesSection profile={profile} />
      <ProfileDocumentsSection profile={profile} />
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

function PublicProfile() {
  const { slug } = useParams()
  const [profile, setProfile] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [documentError, setDocumentError] = useState('')
  const [direction, setDirection] = useState('newest')

  useEffect(() => {
    let active = true

    async function loadPublicProfile() {
      setLoading(true)
      setError('')
      setDocumentError('')
      setDirection('newest')
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, slug, display_name, headline, bio, avatar_url, is_public')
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
        setLoading(false)
        return
      }

      const [certificateResult, documentResult] = await Promise.all([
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
      ])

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
      }
      setLoading(false)
    }

    loadPublicProfile()
    return () => { active = false }
  }, [slug])

  if (loading) return <main className="public-status">Loading profile…</main>
  if (error) return <main className="public-status" role="alert">{error}</main>
  if (!profile) {
    return (
      <main className="public-status">
        <h1>Profile unavailable</h1>
        <p>This profile is private or does not exist.</p>
      </main>
    )
  }

  const orderedCertificates = [...certificates].sort((first, second) => {
    return compareTimelineDates(first, second, direction)
  })
  const yearGroups = orderedCertificates.reduce((groups, certificate) => {
    const timelineDate = getCertificateTimelineDate(certificate)
    const year = timelineDate ? timelineDate.slice(0, 4) : 'Undated'
    if (!groups[year]) groups[year] = []
    groups[year].push(certificate)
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
        <Link className="public-profile-signin" to="/signin">Create your own profile</Link>
      </header>

      {documentError && <p className="error" role="alert">{documentError}</p>}

      <section className="public-timeline" aria-label="Learning timeline">
        <div className="public-timeline-heading">
          <div>
            <h2>Learning timeline</h2>
            <p>{certificates.length} public {certificates.length === 1 ? 'item' : 'items'}</p>
          </div>
          <div className="sort-toggle" role="group" aria-label="Timeline order">
            <button type="button" aria-pressed={direction === 'oldest'} onClick={() => setDirection('oldest')}>Oldest first</button>
            <button type="button" aria-pressed={direction === 'newest'} onClick={() => setDirection('newest')}>Newest first</button>
          </div>
        </div>

        {orderedCertificates.length === 0 ? (
          <p className="public-empty">No public timeline entries yet.</p>
        ) : (
          orderedYearGroups.map(([year, yearCertificates]) => (
            <section className="timeline-year-group" key={year}>
              <h3 className="timeline-year">{year}</h3>
              {yearCertificates.map((certificate) => {
                const documents = (certificate.certificate_documents || [])
                  .filter((document) => document.is_public && isHttpUrl(document.url))
                  .sort((first, second) => first.sort_order - second.sort_order)
                const hasVerificationLink = isHttpUrl(certificate.verification_url)

                return (
                  <article className="timeline-row" key={certificate.id}>
                    <div className="timeline-date">
                      {formatCertificateTimelineDate(certificate)}
                    </div>
                    <div className="timeline-rail" aria-hidden="true"><span /></div>
                    <div className="timeline-card">
                      <div className="timeline-card-content">
                        <h4>{certificate.title}</h4>
                        {certificate.kind === 'document' && <p className="trust-label">Document</p>}
                        {certificate.issuer_name && <p className="timeline-issuer">{certificate.issuer_name}</p>}
                        {certificate.expiry_date && (
                          <p className="timeline-expiry">
                            Expires {formatCertificateDate(certificate.expiry_date, 'full')}
                          </p>
                        )}
                        {certificate.description && <p className="certificate-description">{certificate.description}</p>}
                        {certificate.credential_id_public && certificate.credential_id && (
                          <p className="credential-id">Credential ID: {certificate.credential_id}</p>
                        )}
                        {(certificate.grading_system || certificate.grade_result) && (
                          <p className="grade-result">
                            {certificate.grading_system ? `${certificate.grading_system}: ` : ''}{certificate.grade_result}
                          </p>
                        )}
                        {certificate.completion_status && (
                          <p className="completion-status">{formatCompletionStatus(certificate.completion_status)}</p>
                        )}
                        {hasVerificationLink && <p className="trust-label">Verification link provided</p>}
                        <div className="timeline-actions">
                          {hasVerificationLink && (
                            <a className="verify-button" href={certificate.verification_url} target="_blank" rel="noopener noreferrer">Verify</a>
                          )}
                          {isHttpUrl(certificate.certificate_url) && (
                            <a href={certificate.certificate_url} target="_blank" rel="noopener noreferrer">
                              Open {certificate.kind === 'document' ? 'document' : 'certificate'}
                            </a>
                          )}
                        </div>
                      </div>
                      {documents.length > 0 && (
                        <div className="timeline-documents" aria-label="Shared certificate documents">
                          {documents.map((document) => <PublicDocument key={document.id} document={document} />)}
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

      {documents.length > 0 && (
        <section className="public-profile-documents" aria-label="Public profile documents">
          <h2>Documents</h2>
          <div className="profile-document-list">
            {documents.map((document) => (
              <article className="profile-document" key={document.id}>
                <PublicDocument document={document} />
                <div>
                  <h3>{document.title}</h3>
                  {document.description && <p>{document.description}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

function PublicDocument({ document }) {
  const [imageFailed, setImageFailed] = useState(false)
  const thumbnailUrl = getDocumentThumbnail(document)
  const hasThumbnail = thumbnailUrl && !imageFailed

  return (
    <a className="public-document" href={document.url} target="_blank" rel="noopener noreferrer">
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
        <span className="public-document-open">Open</span>
      </span>
    </a>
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
      <Route path="/u/:slug" element={<PublicProfile />} />
      <Route path="*" element={<Navigate to={session ? '/dashboard' : '/signin'} replace />} />
    </Routes>
  )
}
