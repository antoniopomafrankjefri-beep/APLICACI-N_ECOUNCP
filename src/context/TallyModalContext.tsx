import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';

interface TallyModalContextType {
  incident: {
    isOpen: boolean;
    pointCode: string | null;
    pointName: string | null;
    open: (pointCode: string, pointName: string) => void;
    close: () => void;
  };
  participation: {
    isOpen: boolean;
    open: () => void;
    close: () => void;
  };
}

const TallyModalContext = createContext<TallyModalContextType | undefined>(undefined);

interface TallyModalProviderProps {
  children: ReactNode;
}

export function TallyModalProvider({ children }: TallyModalProviderProps) {
  const [incidentState, setIncidentState] = useState<{
    isOpen: boolean;
    pointCode: string | null;
    pointName: string | null;
  }>({ isOpen: false, pointCode: null, pointName: null });

  const [participationOpen, setParticipationOpen] = useState(false);

  const openIncident = useCallback((pointCode: string, pointName: string) => {
    setIncidentState({ isOpen: true, pointCode, pointName });
  }, []);

  const closeIncident = useCallback(() => {
    setIncidentState({ isOpen: false, pointCode: null, pointName: null });
  }, []);

  const openParticipation = useCallback(() => {
    setParticipationOpen(true);
  }, []);

  const closeParticipation = useCallback(() => {
    setParticipationOpen(false);
  }, []);

  return (
    <TallyModalContext.Provider value={{
      incident: { ...incidentState, open: openIncident, close: closeIncident },
      participation: { isOpen: participationOpen, open: openParticipation, close: closeParticipation }
    }}>
      {children}
    </TallyModalContext.Provider>
  );
}

export function useTallyModal() {
  const context = useContext(TallyModalContext);
  if (!context) {
    throw new Error('useTallyModal must be used within a TallyModalProvider');
  }
  return context;
}