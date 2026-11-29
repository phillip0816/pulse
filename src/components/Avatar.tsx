// Profile photo, or initials on the paper/ink palette when there's no photo.
export function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '·'
  return url ? (
    <img className="avatar" src={url} alt="" width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <span className="avatar avatar-initials" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials}
    </span>
  )
}
