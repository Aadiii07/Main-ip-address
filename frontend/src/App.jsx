import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import ParticlesBackground from './components/ParticlesBackground';
import SearchBar from './components/SearchBar';
import ResultsCard from './components/ResultsCard';
import MapSection from './components/MapSection';
import HamburgerMenu from './components/HamburgerMenu';
import Chatbot from './components/Chatbot';
import { fetchIpIntelligence, resolveDomain } from './services/api';

// Helper to detect domain strings
const isDomain = (query) => {
  const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/;
  return domainRegex.test(query) && !/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(query);
};

function App() {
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

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('searchHistory');
  };

  useEffect(() => {
    // Apply dark mode class to html element
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Auto-fetch user's IP on initial mount
  const handleSearch = useCallback(async (query) => {
    setIsLoading(true);
    setError(null);
    setData(null);

    try {
      let finalQuery = query;
      let domainData = null;

      // If it looks like a domain, resolve it first
      if (query && isDomain(query)) {
        const resolution = await resolveDomain(query);
        if (resolution.success && resolution.data.primaryIp) {
          finalQuery = resolution.data.primaryIp;
          domainData = resolution.data;
        } else {
          throw new Error('Could not resolve domain to IP');
        }
      }

      // Fetch IP intelligence
      const ipDataResponse = await fetchIpIntelligence(finalQuery);
      
      if (ipDataResponse.success) {
        const combinedData = {
          ...ipDataResponse.data,
          ...(domainData ? { 
            domain: domainData.domain, 
            primaryIp: domainData.primaryIp,
            reverseHostnames: domainData.reverseHostnames
          } : {})
        };
        
        setData(combinedData);

        // Update history if it was an explicit search
        if (query) {
          const newHistoryItem = {
            id: Date.now(),
            query: query,
            timestamp: new Date().toISOString()
          };
          
          setHistory(prev => {
            const filtered = prev.filter(item => item.query !== query);
            const newHistory = [newHistoryItem, ...filtered].slice(0, 10); // Keep last 10
            localStorage.setItem('searchHistory', JSON.stringify(newHistory));
            return newHistory;
          });
        }
      } else {
        throw new Error('Failed to fetch intelligence data');
      }

    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => handleSearch(''), 0);
    return () => clearTimeout(t);
  }, [handleSearch]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);


  return (
    <div className="min-h-screen font-sans relative overflow-x-hidden">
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
        />
        
        <main className="grid grid-cols-1 gap-8">
          <div className="space-y-8 w-full max-w-4xl mx-auto">
            {/* Search Section */}
            <div className="text-center space-y-6 mb-12">
              <h2 className="text-3xl md:text-5xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                Discover Network Insights
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Enter an IP address or domain name to uncover location, ISP, and network routing details in real-time.
              </p>
              <SearchBar onSearch={handleSearch} isLoading={isLoading} />
              
              {error && (
                <div className="p-4 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-xl max-w-2xl mx-auto border border-red-200 dark:border-red-800 animate-fade-in">
                  {error}
                </div>
              )}
            </div>

            {/* Results Section */}
            {data && (
              <div className="space-y-8 animate-slide-up">
                <ResultsCard data={data} />
                
                {data.location && data.location.lat && data.location.lng && (
                  <MapSection 
                    lat={data.location.lat} 
                    lng={data.location.lng} 
                    city={data.location.city} 
                    country={data.location.countryCode} 
                  />
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      <footer className="text-center py-6 text-sm text-slate-500 dark:text-slate-400">
        <p>Disclaimer: This tool provides publicly available network-level data only.</p>
      </footer>

      <Chatbot contextData={data} />
    </div>
  );
}

export default App;
