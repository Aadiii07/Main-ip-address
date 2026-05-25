import { useState, useEffect, useCallback } from 'react';
import { Toaster, toast } from 'sonner';
import Header from './components/Header';
import ParticlesBackground from './components/ParticlesBackground';
import SearchBar from './components/SearchBar';
import ResultsCard from './components/ResultsCard';
import MapSection from './components/MapSection';
import HamburgerMenu from './components/HamburgerMenu';
import Chatbot from './components/Chatbot';
import ThreatAnalysisCard from './components/ThreatAnalysisCard';
import DeepAnalysisCard from './components/DeepAnalysisCard';
import AISummaryCard from './components/AISummaryCard';
import DomainIntelCard from './components/DomainIntelCard';
import ExportBar from './components/ExportBar';
import AuthModal from './components/AuthModal';
import ProfileSettings from './components/ProfileSettings';
import AdminPanel from './components/AdminPanel';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import LiveActivityFeed from './components/LiveActivityFeed';
import { ResultsSkeleton, CardSkeleton, MapSkeleton } from './components/LoadingSkeleton';
import {
  fetchIpIntelligence,
  resolveDomain,
  fetchWhois,
  fetchDns,
  getApiError,
} from './services/api';
import { normalizeIntel } from './utils/normalizeIntel';
import { useRetry } from './hooks/useRetry';
import { useAuth } from './context/AuthContext';
import {
  incrementGuestSearchCount,
  isGuestLimitReached,
  GUEST_SEARCH_LIMIT,
} from './utils/guestSearch';

const isDomain = (query) => {
  const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/;
  return domainRegex.test(query) && !/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(query);
};

const applyTheme = (theme) => {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    localStorage.setItem('theme', 'dark');
    return true;
  }
  if (theme === 'light') {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', 'light');
    return false;
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (prefersDark) document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
  localStorage.setItem('theme', prefersDark ? 'dark' : 'light');
  return prefersDark;
};

function App() {
  const { user, isAuthenticated } = useAuth();

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' ||
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [whois, setWhois] = useState(null);
  const [dns, setDns] = useState(null);
  const [lastQuery, setLastQuery] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [guestLimitModal, setGuestLimitModal] = useState(false);
  const [guestBlocked, setGuestBlocked] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('searchHistory');
        return saved ? JSON.parse(saved) : [];
      }
    } catch (err) {
      console.error('Failed to parse history', err);
    }
    return [];
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (user?.preferences?.theme) {
      setDarkMode(applyTheme(user.preferences.theme));
    }
  }, [user?.preferences?.theme]);

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('searchHistory');
    toast.success('Search history cleared');
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const performSearch = useCallback(async (query, { isBootstrap = false } = {}) => {
    let finalQuery = query;
    let domainData = null;
    const searchedDomain = query && isDomain(query) ? query : null;

    if (searchedDomain) {
      const resolution = await resolveDomain(searchedDomain);
      const resolved = resolution.data;
      if (resolution.success && resolved?.primaryIp) {
        finalQuery = resolved.primaryIp;
        domainData = resolved;
        try {
          const [whoisRes, dnsRes] = await Promise.all([
            fetchWhois(searchedDomain),
            fetchDns(searchedDomain),
          ]);
          if (whoisRes.success) setWhois(whoisRes.data);
          if (dnsRes.success) setDns(dnsRes.data);
        } catch {
          /* optional */
        }
      } else {
        throw new Error('Could not resolve domain to IP');
      }
    }

    const ipDataResponse = await fetchIpIntelligence(finalQuery, { includeAi: true });
    if (!ipDataResponse.success) throw new Error('Failed to fetch intelligence data');

    return {
      combinedData: normalizeIntel({
        ...ipDataResponse.data,
        ...(domainData ? {
          domain: domainData.domain || searchedDomain,
          primaryIp: domainData.primaryIp,
          reverseHostnames: domainData.reverseHostnames,
        } : {}),
      }),
      query,
    };
  }, []);

  const { execute: searchWithRetry, retrying } = useRetry(
    (query, opts) => performSearch(query, opts),
    2,
    1500
  );

  const handleSearch = useCallback(async (query, options = {}) => {
    const isBootstrap = options.isBootstrap === true;

    if (!isAuthenticated && !isBootstrap && isGuestLimitReached()) {
      setGuestBlocked(true);
      setGuestLimitModal(true);
      setAuthOpen(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setData(null);
    setWhois(null);
    setDns(null);

    try {
      const { combinedData } = await searchWithRetry(query, options);
      setData(combinedData);
      setLastQuery(query || combinedData.ip);

      if (!isAuthenticated && !isBootstrap) {
        const count = incrementGuestSearchCount();
        if (count >= GUEST_SEARCH_LIMIT) {
          setGuestBlocked(true);
          setGuestLimitModal(true);
          setAuthOpen(true);
        }
      } else if (isAuthenticated) {
        setGuestBlocked(false);
      }

      if (query) {
        const newHistoryItem = {
          id: Date.now(),
          query,
          timestamp: new Date().toISOString(),
        };
        setHistory((prev) => {
          const filtered = prev.filter((item) => item.query !== query);
          const newHistory = [newHistoryItem, ...filtered].slice(0, 10);
          localStorage.setItem('searchHistory', JSON.stringify(newHistory));
          return newHistory;
        });
      }
      if (retrying) toast.success('Connected after retry');
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'GUEST_LIMIT' || err.response?.status === 403) {
        setGuestBlocked(true);
        setGuestLimitModal(true);
        setAuthOpen(true);
        setError('Free search limit reached. Sign in for unlimited searches.');
        toast.error('Free search limit reached');
      } else {
        const msg = getApiError(err, 'An unexpected error occurred');
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchWithRetry, retrying, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      setGuestBlocked(false);
      setGuestLimitModal(false);
    } else if (isGuestLimitReached()) {
      setGuestBlocked(true);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated && isGuestLimitReached()) {
      setGuestBlocked(true);
      return undefined;
    }
    const t = setTimeout(() => handleSearch('', { isBootstrap: true }), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);
  const setThemeFromSettings = (isDark) => setDarkMode(isDark);

  return (
    <div className="min-h-screen font-sans relative overflow-x-hidden">
      <Toaster position="top-center" richColors closeButton />
      <ParticlesBackground darkMode={darkMode} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <Header onMenuClick={() => setIsMenuOpen(true)} />
        <HamburgerMenu
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          history={history}
          onHistoryClick={handleSearch}
          clearHistory={clearHistory}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          onAuthClick={() => { setAuthOpen(true); setIsMenuOpen(false); }}
          onProfileClick={() => setProfileOpen(true)}
          onAdminClick={() => setAdminOpen(true)}
        />

        <main className="grid grid-cols-1 gap-8">
          <div className="space-y-8 w-full max-w-4xl mx-auto">
            <div className="text-center space-y-6 mb-12">
              <h2 className="text-3xl md:text-5xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                Discover Network Insights
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Enter an IP address or domain name to uncover location, ISP, and network routing details in real-time.
              </p>
              <SearchBar
                onSearch={handleSearch}
                isLoading={isLoading}
                disabled={!isAuthenticated && guestBlocked}
              />
              {!isAuthenticated && guestBlocked && (
                <p className="text-sm text-amber-600 dark:text-amber-400 max-w-2xl mx-auto">
                  Create a free account to continue unlimited IP intelligence searches.
                </p>
              )}

              {error && (
                <div className="p-4 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-xl max-w-2xl mx-auto border border-red-200 dark:border-red-800 animate-fade-in">
                  {error}
                </div>
              )}
            </div>

            {isLoading && !data && (
              <div className="space-y-8">
                <ResultsSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <MapSkeleton />
              </div>
            )}

            {data && (
              <div
                id="ip-report-export"
                className={`space-y-8 animate-slide-up ${guestBlocked && !isAuthenticated ? 'blur-md pointer-events-none select-none' : ''}`}
              >
                <ResultsCard data={data} />
                <ExportBar data={data} query={lastQuery} />
                {user?.role === 'admin' && <AnalyticsDashboard />}
                <ThreatAnalysisCard data={data} />
                <DeepAnalysisCard data={data} loading={isLoading} />
                <AISummaryCard data={data} />
                {(whois || dns) && <DomainIntelCard whois={whois} dns={dns} />}

                {data.location?.lat != null && data.location?.lng != null && (
                  <MapSection
                    lat={data.location.lat}
                    lng={data.location.lng}
                    city={data.location.city}
                    country={data.location.countryCode}
                  />
                )}
                <LiveActivityFeed />
              </div>
            )}
          </div>
        </main>
      </div>

      <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
        <p>Disclaimer: This tool provides publicly available network-level data only.</p>
      </footer>

      <Chatbot contextData={data} />
      <AuthModal
        isOpen={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setGuestLimitModal(false);
        }}
        guestLimit={guestLimitModal}
      />
      <ProfileSettings
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        darkMode={darkMode}
        onThemeChange={setThemeFromSettings}
      />
      <AdminPanel isOpen={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

export default App;
