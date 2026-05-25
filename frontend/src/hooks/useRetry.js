import { useCallback, useState } from 'react';

export const useRetry = (asyncFn, maxRetries = 3, delayMs = 1000) => {
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);

  const execute = useCallback(
    async (...args) => {
      let lastError;
      for (let i = 0; i <= maxRetries; i++) {
        try {
          setAttempt(i);
          if (i > 0) setRetrying(true);
          const result = await asyncFn(...args);
          setRetrying(false);
          return result;
        } catch (err) {
          lastError = err;
          if (i < maxRetries) {
            await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
          }
        }
      }
      setRetrying(false);
      throw lastError;
    },
    [asyncFn, maxRetries, delayMs]
  );

  return { execute, attempt, retrying };
};

export default useRetry;
