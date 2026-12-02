export function WhatsAppIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.031 2C6.504 2 2.008 6.495 2.008 12.022c0 1.766.462 3.49 1.339 5.01L2 22l5.105-1.338a9.978 9.978 0 0 0 4.926 1.298h.004c5.526 0 10.022-4.496 10.022-10.022C22.057 6.495 17.558 2 12.031 2Z"
        fill="#25D366"
      />
      <path
        d="M17.535 15.16c-.232.654-1.363 1.253-1.883 1.326-.481.069-1.095.098-1.767-.112-.409-.129-.933-.303-1.606-.593-2.826-1.221-4.671-4.082-4.812-4.27-.14-.188-1.148-1.529-1.148-2.917 0-1.388.727-2.069.985-2.351.258-.282.563-.352.75-.352.188 0 .375.002.539.01.173.008.405-.066.634.484.234.564.797 1.949.867 2.09.07.141.117.306.024.494-.094.188-.141.305-.282.47-.14.164-.296.367-.422.493-.141.141-.287.294-.123.576.164.282.73 1.204 1.568 1.951 1.077.96 1.985 1.258 2.267 1.399.282.141.446.117.61-.07.164-.188.703-.822.891-1.104.188-.282.375-.235.633-.141.258.094 1.642.775 1.924.916.282.141.469.211.54.329.07.117.07.681-.162 1.335Z"
        fill="#FFFFFF"
      />
    </svg>
  )
}

export function IndiaFlag({ size = 28 }: { size?: number }) {
  const height = Math.round(size * 0.72)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 30 22"
      fill="none"
      aria-label="India flag"
      className="flag-svg"
    >
      <rect width="30" height="22" rx="4" fill="#FFFFFF" />
      <path d="M0 4C0 1.79086 1.79086 0 4 0H26C28.2091 0 30 1.79086 30 4V7.33H0V4Z" fill="#FF9933" />
      <path d="M0 14.67H30V18C30 20.2091 28.2091 22 26 22H4C1.79086 22 0 20.2091 0 18V14.67Z" fill="#138808" />
      <circle cx="15" cy="11" r="2.6" stroke="#000080" strokeWidth="1.1" />
      <circle cx="15" cy="11" r="0.7" fill="#000080" />
    </svg>
  )
}

export function UsaFlag({ size = 28 }: { size?: number }) {
  const height = Math.round(size * 0.72)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 30 22"
      fill="none"
      aria-label="USA flag"
      className="flag-svg"
    >
      <clipPath id="us-flag-clip">
        <rect width="30" height="22" rx="4" />
      </clipPath>
      <g clipPath="url(#us-flag-clip)">
        <rect width="30" height="22" fill="#FFFFFF" />
        <rect y="0" width="30" height="2.2" fill="#B22234" />
        <rect y="4.4" width="30" height="2.2" fill="#B22234" />
        <rect y="8.8" width="30" height="2.2" fill="#B22234" />
        <rect y="13.2" width="30" height="2.2" fill="#B22234" />
        <rect y="17.6" width="30" height="2.2" fill="#B22234" />
        <rect y="19.8" width="30" height="2.2" fill="#B22234" />
        <rect width="13" height="11" fill="#3C3B6E" />
        <circle cx="3" cy="2.8" r="0.8" fill="#FFFFFF" />
        <circle cx="6.5" cy="2.8" r="0.8" fill="#FFFFFF" />
        <circle cx="10" cy="2.8" r="0.8" fill="#FFFFFF" />
        <circle cx="4.7" cy="5.5" r="0.8" fill="#FFFFFF" />
        <circle cx="8.2" cy="5.5" r="0.8" fill="#FFFFFF" />
        <circle cx="3" cy="8.2" r="0.8" fill="#FFFFFF" />
        <circle cx="6.5" cy="8.2" r="0.8" fill="#FFFFFF" />
        <circle cx="10" cy="8.2" r="0.8" fill="#FFFFFF" />
      </g>
    </svg>
  )
}

export function CountryFlagIcon({
  country,
  size = 28,
}: {
  country: 'IN' | 'US'
  size?: number
}) {
  return country === 'IN' ? <IndiaFlag size={size} /> : <UsaFlag size={size} />
}
