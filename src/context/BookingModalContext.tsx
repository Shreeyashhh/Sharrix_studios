import { createContext, useCallback, useContext, useState } from 'react';

interface BookingModalContextValue {
  isOpen: boolean;
  initialService: string;
  openBooking: (service?: string) => void;
  closeBooking: () => void;
}

const BookingModalContext = createContext<BookingModalContextValue | null>(null);

export function BookingModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initialService, setInitialService] = useState('Recording Sessions');

  const openBooking = useCallback((service = 'Recording Sessions') => {
    setInitialService(service);
    setIsOpen(true);
  }, []);

  const closeBooking = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <BookingModalContext.Provider value={{ isOpen, initialService, openBooking, closeBooking }}>
      {children}
    </BookingModalContext.Provider>
  );
}

export function useBookingModal(): BookingModalContextValue {
  const ctx = useContext(BookingModalContext);
  if (!ctx) throw new Error('useBookingModal must be used within BookingModalProvider');
  return ctx;
}
