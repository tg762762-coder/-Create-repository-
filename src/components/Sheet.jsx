import { useEffect } from 'react';
import Icon from './Icon.jsx';

/** Bottom-sheet dialog used for payment confirmation and approval. */
export default function Sheet({ open, onClose, title, subtitle, children, footer, dismissable = true }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissable) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, dismissable]);

  if (!open) return null;
  return (
    <div
      className="sheet-backdrop"
      role="presentation"
      onClick={() => dismissable && onClose?.()}
    >
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-grab" />
        <div className="sheet-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="sheet-sub">{subtitle}</p>}
          </div>
          {dismissable && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}
