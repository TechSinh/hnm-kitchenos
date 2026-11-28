import { createContext, useContext } from 'react';

export const ERPContext = createContext();
export const useERP = () => useContext(ERPContext);
