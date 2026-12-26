import { useSyncExternalStore } from 'react';
import { isLoading, subscribeLoading } from './loadingStore';

/** True while at least one counted request is running. */
export const useGlobalLoading = (): boolean => useSyncExternalStore(subscribeLoading, isLoading, isLoading);
