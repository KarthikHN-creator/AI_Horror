import { create } from 'zustand';
const savedCalm = localStorage.getItem('hr-calm') === 'true';
export const useSettings = create(set => ({ calm: savedCalm || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false), effects: true, sound: false, setCalm: calm => { localStorage.setItem('hr-calm', String(calm)); set({ calm }); }, setEffects: effects => set({ effects }), setSound: sound => set({ sound }) }));
