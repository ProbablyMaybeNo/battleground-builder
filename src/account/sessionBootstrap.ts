import {installSessionOnlyPersistence} from './sessionPersistence';

// This is the first import in main.tsx, so stores initialized by the rest of
// the app see session-scoped storage from their first read and write.
if (typeof window !== 'undefined') installSessionOnlyPersistence();
