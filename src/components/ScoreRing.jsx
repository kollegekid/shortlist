export default function ScoreRing({ score }) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="position-relative d-inline-block">
      <svg className="score-ring" viewBox="0 0 120 120" aria-label={`Match score ${score}`}>
        <circle className="track" cx="60" cy="60" r={radius} />
        <circle
          className="progress"
          cx="60"
          cy="60"
          r={radius}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      <div
        className="position-absolute top-50 start-50 translate-middle text-center"
        style={{ width: 90 }}
      >
        <div className="brand-font" style={{ fontSize: '1.75rem', lineHeight: 1 }}>
          {score}
        </div>
        <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>match</div>
      </div>
    </div>
  )
}
