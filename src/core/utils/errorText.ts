/** The short reason of a failure for the console. The whole error can carry server answers or personal data. */
export const errorText = (err: unknown): string => (err instanceof Error ? err.message : 'Unknown error');
