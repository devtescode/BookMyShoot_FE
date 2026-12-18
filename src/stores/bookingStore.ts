import { create } from 'zustand';

export interface BookingDraft {
  packageId: string | null;
  date: string | null;
  startTime: string | null;
  location: string;
  notes: string;
}

interface BookingState extends BookingDraft {
  setPackage: (packageId: string) => void;
  setSlot: (date: string, startTime: string) => void;
  setDetails: (location: string, notes: string) => void;
  reset: () => void;
}

const initial: BookingDraft = {
  packageId: null,
  date: null,
  startTime: null,
  location: '',
  notes: '',
};

export const useBookingStore = create<BookingState>()((set) => ({
  ...initial,
  setPackage: (packageId) => set({ packageId }),
  setSlot: (date, startTime) => set({ date, startTime }),
  setDetails: (location, notes) => set({ location, notes }),
  reset: () => set(initial),
}));
