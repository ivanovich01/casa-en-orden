import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Settings = { largeText: boolean; readAloud: boolean; simpleMode: boolean };

const defaults: Settings = { largeText: false, readAloud: false, simpleMode: false };
const KEY = 'casa-en-orden:ajustes';

type Ctx = Settings & { set: (patch: Partial<Settings>) => void; scale: number };

const SettingsContext = createContext<Ctx>({ ...defaults, set: () => {}, scale: 1 });

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Settings>(defaults);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setS({ ...defaults, ...JSON.parse(raw) }))
      .catch(() => {});
  }, []);

  const set = (patch: Partial<Settings>) =>
    setS((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

  return (
    <SettingsContext.Provider value={{ ...s, set, scale: s.largeText ? 1.15 : 1 }}>{children}</SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
