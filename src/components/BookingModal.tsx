import { useEffect } from 'react';
import { useBookingModal } from '../context/BookingModalContext';
import { BookingWizard } from './BookingWizard';
import { IconClose } from './Icons';

export function BookingModal() {
  const { isOpen, initialService, closeBooking } = useBookingModal();

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBooking();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeBooking]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Booking & Enquiry"
      onClick={closeBooking}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={closeBooking}
          aria-label="Close"
        >
          <IconClose size={18} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '2rem', paddingInline: '2rem' }}>
          <span className="eyebrow center" style={{ marginBottom: '0.6rem' }}>
            Reservations
          </span>
          <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>
            Book or Send an Enquiry
          </h2>
        </div>

        <BookingWizard initialService={initialService} isModal onClose={closeBooking} />
      </div>
    </div>
  );
}
