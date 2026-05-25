const COUNT_KEY = 'guestSearchCount';
export const GUEST_ID_KEY = 'guest_client_id';
const ID_KEY = GUEST_ID_KEY;
export const GUEST_SEARCH_LIMIT = 2;

export const getGuestClientId = () => {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    id = `g_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(ID_KEY, id);
  }
  return id;
};

export const getGuestSearchCount = () => {
  if (typeof window === 'undefined') return 0;
  const legacy = localStorage.getItem('guest_search_count');
  if (legacy && !localStorage.getItem(COUNT_KEY)) {
    localStorage.setItem(COUNT_KEY, legacy);
    localStorage.removeItem('guest_search_count');
  }
  return parseInt(localStorage.getItem(COUNT_KEY) || '0', 10);
};

export const incrementGuestSearchCount = () => {
  const next = getGuestSearchCount() + 1;
  localStorage.setItem(COUNT_KEY, String(next));
  return next;
};

export const isGuestLimitReached = () => getGuestSearchCount() >= GUEST_SEARCH_LIMIT;

export const clearGuestSearchCount = () => {
  localStorage.removeItem(COUNT_KEY);
  localStorage.removeItem('guest_search_count');
};
