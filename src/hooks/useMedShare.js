import { useContext } from 'react';
import { MedShareContext } from '../context/medShareStore';

/**
 * Access shared MedShare navigation, mock inventory, donations, and verification state.
 */
export function useMedShare() {
  const ctx = useContext(MedShareContext);
  if (!ctx) {
    throw new Error('useMedShare must be used within a MedShareProvider');
  }
  return ctx;
}
