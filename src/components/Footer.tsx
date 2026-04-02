import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Twitter } from 'lucide-react';

export function Footer() {
  return (
    <footer className="w-full bg-black/20 backdrop-blur-md border-t border-white/10 mt-auto">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Left: Logo & Copyright */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img 
                src="/logo.png" 
                alt="CLOISONNÉ Logo" 
                className="h-6 w-auto object-contain opacity-80 hover:opacity-100 transition-opacity drop-shadow-md" 
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.nextElementSibling?.classList.remove('hidden');
                }} 
              />
              <span className="text-lg font-serif font-bold text-gold-500 tracking-widest uppercase hidden drop-shadow-md">
                CLOISONNÉ
              </span>
            </Link>
            <span className="text-xs text-gray-500 tracking-wider sm:border-l sm:border-white/10 sm:pl-4">
              &copy; {new Date().getFullYear()} CLOISONNÉ Artisans.
            </span>
          </div>
          
          {/* Center: Links */}
          <div className="flex flex-wrap justify-center gap-6">
            <a href="#" className="text-xs font-medium tracking-widest uppercase text-gray-400 hover:text-white transition-colors">About The Craft</a>
            <a href="#" className="text-xs font-medium tracking-widest uppercase text-gray-400 hover:text-white transition-colors">Museum Shop</a>
            <a href="#" className="text-xs font-medium tracking-widest uppercase text-gray-400 hover:text-white transition-colors">Contact</a>
          </div>

          {/* Right: Socials */}
          <div className="flex items-center gap-4">
            <a href="#" className="text-gray-400 hover:text-white transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors"><Facebook className="h-4 w-4" /></a>
            <a href="#" className="text-gray-400 hover:text-white transition-colors"><Twitter className="h-4 w-4" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
