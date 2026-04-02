import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
  const { user, isAdmin, loginWithGoogle, logout } = useAuth();
  const location = useLocation();

  if (location.pathname === '/admin') {
    return null;
  }

  return (
    <>
      {/* Placeholder to prevent layout shift since navbar is fixed. Hidden on home page so navbar floats over hero. */}
      {location.pathname !== '/' && location.pathname !== '/3d' && (
        <div className="h-20 w-full bg-transparent" aria-hidden="true"></div>
      )}

      <svg style={{ display: 'none' }}>
        <filter id="glass-distortion" x="-50%" y="-50%" width="200%" height="200%" filterUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.01" numOctaves="1" seed="5" result="turbulence"></feTurbulence>
          <feComponentTransfer in="turbulence" result="mapped">
            <feFuncR type="gamma" amplitude="1" exponent="10" offset="0.5"></feFuncR>
            <feFuncG type="gamma" amplitude="0" exponent="1" offset="0"></feFuncG>
            <feFuncB type="gamma" amplitude="0" exponent="1" offset="0.5"></feFuncB>
          </feComponentTransfer>
          <feGaussianBlur in="turbulence" stdDeviation="5" result="softMap"></feGaussianBlur>
          <feSpecularLighting in="softMap" surfaceScale="5" specularConstant="1" specularExponent="100" lightingColor="white" result="specLight">
            <fePointLight x="-200" y="-200" z="300"></fePointLight>
          </feSpecularLighting>
          <feComposite in="specLight" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="litImage"></feComposite>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="160" xChannelSelector="R" yChannelSelector="G" result="displaced1"></feDisplacementMap>
          <feColorMatrix in="displaced1" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedR"></feColorMatrix>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="150" xChannelSelector="R" yChannelSelector="G" result="displaced2"></feDisplacementMap>
          <feColorMatrix in="displaced2" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="displacedG"></feColorMatrix>
          <feDisplacementMap in="SourceGraphic" in2="softMap" scale="140" xChannelSelector="R" yChannelSelector="G" result="displaced3"></feDisplacementMap>
          <feColorMatrix in="displaced3" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="displacedB"></feColorMatrix>
          <feBlend in="displacedR" in2="displacedG" mode="screen" result="blend1"></feBlend>
          <feBlend in="blend1" in2="displacedB" mode="screen"></feBlend>
        </filter>
      </svg>

      <div className="fixed top-4 left-0 w-full z-50 px-4 sm:px-6 lg:px-8 pointer-events-none">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between pointer-events-auto">
          {/* Left: logo image */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center gap-2">
              <img 
                src="/logo.png" 
                alt="CLOISONNÉ Logo" 
                className="h-8 w-auto object-contain hover:opacity-80 transition-opacity drop-shadow-md" 
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.nextElementSibling?.classList.remove('hidden');
                }} 
              />
              <span className="text-2xl font-serif font-bold text-gold-500 tracking-widest uppercase hidden drop-shadow-md">
                CLOISONNÉ
              </span>
            </Link>
          </div>

          {/* Center: liquid-glass rounded-full pill */}
          <div className="hidden md:block relative overflow-hidden rounded-full shadow-[0_0_4px_rgba(0,0,0,0.07),0_0_16px_rgba(0,0,0,0.02)]">
            {/* The effect layer with the SVG filter */}
            <div 
              className="absolute inset-0 z-0 rounded-full overflow-hidden"
              style={{
                filter: 'url(#glass-distortion)',
                backdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
                WebkitBackdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
              }}
            ></div>

            {/* The content layer with the gradient border */}
            <div className="relative z-10 rounded-full bg-black/10 flex items-center gap-1 px-2 py-1.5 overflow-hidden">
              {/* The gradient border pseudo-element equivalent */}
              <div 
                className="absolute inset-0 rounded-full pointer-events-none mix-blend-overlay"
                style={{
                  background: 'linear-gradient(12deg, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 90%)',
                  padding: '2px',
                  WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  WebkitMaskClip: 'content-box, padding-box',
                  WebkitMaskComposite: 'xor',
                  maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                  maskClip: 'content-box, padding-box',
                  maskComposite: 'exclude',
                }}
              ></div>

              <Link to="/" className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all tracking-widest uppercase ${location.pathname === '/' ? 'bg-white/20 text-white shadow-sm' : 'text-gray-200 hover:text-white hover:bg-white/10'}`}>Home</Link>
              <Link to="/3d" className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all tracking-widest uppercase ${location.pathname === '/3d' ? 'bg-white/20 text-white shadow-sm' : 'text-gray-200 hover:text-white hover:bg-white/10'}`}>3D Experience</Link>
              <Link to="/process" className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all tracking-widest uppercase ${location.pathname === '/process' ? 'bg-white/20 text-white shadow-sm' : 'text-gray-200 hover:text-white hover:bg-white/10'}`}>制作流程</Link>
              <Link to="/" className={`relative z-20 px-4 py-2 rounded-full text-sm font-medium transition-all tracking-widest uppercase ${location.pathname === '/about' ? 'bg-white/20 text-white shadow-sm' : 'text-gray-200 hover:text-white hover:bg-white/10'}`}>About Us</Link>
            </div>
          </div>

          {/* Right: User Actions */}
          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4 relative overflow-hidden rounded-full shadow-[0_0_4px_rgba(0,0,0,0.07),0_0_16px_rgba(0,0,0,0.02)]">
                <div 
                  className="absolute inset-0 z-0 rounded-full overflow-hidden"
                  style={{
                    filter: 'url(#glass-distortion)',
                    backdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
                    WebkitBackdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
                  }}
                ></div>
                <div className="relative z-10 rounded-full bg-black/10 flex items-center gap-3 px-3 py-1.5 overflow-hidden">
                  <div 
                    className="absolute inset-0 rounded-full pointer-events-none mix-blend-overlay"
                    style={{
                      background: 'linear-gradient(12deg, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 90%)',
                      padding: '2px',
                      WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                      WebkitMaskClip: 'content-box, padding-box',
                      WebkitMaskComposite: 'xor',
                      maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                      maskClip: 'content-box, padding-box',
                      maskComposite: 'exclude',
                    }}
                  ></div>
                  
                  {isAdmin && (
                    <Link 
                      to="/admin"
                      className="p-1.5 text-gray-300 hover:text-white transition-colors relative z-20"
                      title="Admin Panel"
                    >
                      <Settings className="h-5 w-5" />
                    </Link>
                  )}
                  <img 
                    src={user.photoURL || `https://ui-avatars.com/api/?name=${user.email}`} 
                    alt="Profile" 
                    className="h-8 w-8 rounded-full border border-white/20 relative z-20"
                    referrerPolicy="no-referrer"
                  />
                  <button 
                    onClick={logout}
                    className="p-1.5 text-gray-300 hover:text-white transition-colors relative z-20"
                    title="Logout"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-full shadow-[0_0_4px_rgba(0,0,0,0.07),0_0_16px_rgba(0,0,0,0.02)]">
                <div 
                  className="absolute inset-0 z-0 rounded-full overflow-hidden"
                  style={{
                    filter: 'url(#glass-distortion)',
                    backdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
                    WebkitBackdropFilter: 'blur(8px) brightness(1.2) saturate(1.2)',
                  }}
                ></div>
                <div className="relative z-10 rounded-full bg-black/10 flex items-center px-1 py-1 overflow-hidden">
                  <div 
                    className="absolute inset-0 rounded-full pointer-events-none mix-blend-overlay"
                    style={{
                      background: 'linear-gradient(12deg, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 90%)',
                      padding: '2px',
                      WebkitMaskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                      WebkitMaskClip: 'content-box, padding-box',
                      WebkitMaskComposite: 'xor',
                      maskImage: 'linear-gradient(#fff 0 0), linear-gradient(#fff 0 0)',
                      maskClip: 'content-box, padding-box',
                      maskComposite: 'exclude',
                    }}
                  ></div>
                  <button 
                    onClick={loginWithGoogle}
                    className="relative z-20 bg-white/20 text-white px-6 py-2 rounded-full font-medium hover:bg-white/30 transition-colors tracking-widest uppercase text-sm"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

