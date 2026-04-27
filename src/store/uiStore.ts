import { create } from 'zustand'

interface UIStore {
  mode: 'drill' | 'game'
  setMode: (mode: 'drill' | 'game') => void
}

export const useUIStore = create<UIStore>()((set) => ({
  mode: 'drill',
  setMode: (mode) => set({ mode }),
}))
