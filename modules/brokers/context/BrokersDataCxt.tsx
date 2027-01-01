"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useMemo,
} from "react";
import { useCRMSharedSetting } from "@/modules/crm-settings/hooks/useCRMSharedSetting";
import { CRMSettingsT } from "@/modules/crm-settings/api/get-shared-settings";

// Define context type
interface CxtType {
  // shared settings
  sharedSettings: CRMSettingsT | undefined;
}

// Create the context
const Cxt = createContext<CxtType | undefined>(undefined);

// Provider component
interface PropsT {
  children: ReactNode;
}

export const BrokersDataCxtProvider: React.FC<PropsT> = ({ children }) => {
  // ** declare and define helper variables
  const { data: sharedSettings } = useCRMSharedSetting();

  // ** return provider
  return (
    <Cxt.Provider value={{ sharedSettings }}>
      {children}
    </Cxt.Provider>
  );
};

// Custom hook to use the context
export const useBrokersDataCxt = () => {
  const context = useContext(Cxt);
  if (context === undefined) {
    throw new Error(
      "useBrokersDataCxt must be used within a BrokersDataCxtProvider"
    );
  }
  return context;
};
