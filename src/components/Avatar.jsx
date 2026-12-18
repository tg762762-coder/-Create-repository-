import { initials } from '../format.js';

export default function Avatar({ user, name, size = 36 }) {
  const username = user?.username || name || '?';
  const color = user?.color || '#5B2C83';
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: `${color}1F`,
        color,
        borderColor: `${color}33`,
      }}
      aria-hidden="true"
    >
      {initials(username)}
    </span>
  );
}
