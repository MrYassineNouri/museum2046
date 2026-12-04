/** Nova, the museum guide — an animated SVG robot (cheap: no extra WebGL context). */
export default function NovaFace({ talking = false, mood = 'happy', size = 64, croupier = false }) {
  return (
    <svg className={`nova-face mood-${mood} ${talking ? 'is-talking' : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="novaHead" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#5fe0b9" />
          <stop offset="70%" stopColor="#1f6b59" />
          <stop offset="100%" stopColor="#123d34" />
        </radialGradient>
        <radialGradient id="novaGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8dffd8" stopOpacity=".55" />
          <stop offset="100%" stopColor="#8dffd8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="46" fill="url(#novaGlow)" className="nova-aura" />
      <line x1="50" y1="8" x2="50" y2="20" stroke="#8de5c1" strokeWidth="2" />
      <circle cx="50" cy="7" r="4" className="nova-antenna" />
      <g className="nova-bob">
        <rect x="18" y="20" width="64" height="56" rx="26" fill="url(#novaHead)" stroke="#9af5d4" strokeOpacity=".5" />
        <rect x="27" y="31" width="46" height="32" rx="14" fill="#06130f" />
        <g className="nova-eyes">
          <ellipse cx="40" cy="45" rx="4.5" ry="5" fill="#cfff83" />
          <ellipse cx="60" cy="45" rx="4.5" ry="5" fill="#cfff83" />
        </g>
        <g className="nova-mouth">
          {[0, 1, 2, 3, 4].map(i => (
            <rect key={i} x={39 + i * 4.6} y="54" width="2.6" height="3" rx="1.3" fill="#8dffd8" style={{ animationDelay: `${i * 0.07}s` }} />
          ))}
        </g>
        {croupier && (
          <g className="nova-bowtie">
            <path d="M40 80 L50 85 L40 90 Z M60 80 L50 85 L60 90 Z" fill="#c4213a" />
            <circle cx="50" cy="85" r="2.5" fill="#ffcf6b" />
          </g>
        )}
      </g>
    </svg>
  );
}
