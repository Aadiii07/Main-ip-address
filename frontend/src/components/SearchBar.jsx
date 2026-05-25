import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';

const SearchBar = ({ onSearch, isLoading, disabled = false }) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() && !isLoading && !disabled) {
      onSearch(query.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto relative group">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter IP Address (e.g. 8.8.8.8) or Domain (e.g. google.com)"
        className="input-field pl-12 pr-24 py-4 text-base md:text-lg shadow-lg group-hover:shadow-xl"
        disabled={isLoading || disabled}
      />
      
      <Search 
        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-brand-light transition-colors" 
        size={24} 
      />
      
      <button
        type="submit"
        disabled={isLoading || disabled || !query.trim()}
        className="absolute right-2 top-1/2 -translate-y-1/2 btn-primary py-2 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
      </button>
    </form>
  );
};

export default SearchBar;
