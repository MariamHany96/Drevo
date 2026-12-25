import React, { createContext, useContext, useState } from 'react';
import { triggerHaptic } from '@platform/nativeBridge';

export type MobileTab =
  | 'home'
  | 'coaches'
  | 'lessons'
  | 'learn'
  | 'profile'
  | 'care'
  | 'rescue'
  | 'cars'
  | 'garage';

export type LearnSegment = 'videos' | 'signs' | 'exams';

interface MobileNavigationContextType {
  activeTab: MobileTab;
  setActiveTab: (tab: MobileTab) => void;
  learnSegment: LearnSegment;
  setLearnSegment: (seg: LearnSegment) => void;
  selectedLearnLessonId: string | null;
  setSelectedLearnLessonId: (id: string | null) => void;
  showAccountSheet: boolean;
  setShowAccountSheet: (open: boolean) => void;
}

const MobileNavigationContext = createContext<MobileNavigationContextType | undefined>(undefined);

export const MobileNavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTabState] = useState<MobileTab>('home');
  const [learnSegment, setLearnSegment] = useState<LearnSegment>('videos');
  const [selectedLearnLessonId, setSelectedLearnLessonId] = useState<string | null>(null);
  const [showAccountSheet, setShowAccountSheet] = useState(false);

  const setActiveTab = (tab: MobileTab) => {
    triggerHaptic('light');
    setActiveTabState(tab);
  };

  return (
    <MobileNavigationContext.Provider
      value={{
        activeTab,
        setActiveTab,
        learnSegment,
        setLearnSegment,
        selectedLearnLessonId,
        setSelectedLearnLessonId,
        showAccountSheet,
        setShowAccountSheet,
      }}
    >
      {children}
    </MobileNavigationContext.Provider>
  );
};

export function useMobileNavigation(): MobileNavigationContextType {
  const ctx = useContext(MobileNavigationContext);
  if (!ctx) {
    throw new Error('useMobileNavigation must be used within MobileNavigationProvider');
  }
  return ctx;
}
