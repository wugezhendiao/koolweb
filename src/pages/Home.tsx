import React, { useEffect, useState, useMemo, useRef } from 'react';
import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { ProductCard, Product } from '../components/ProductCard';
import { ProductSkeleton } from '../components/ProductSkeleton';
import { motion, AnimatePresence, useScroll, useTransform, cubicBezier } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag, Search, Filter } from 'lucide-react';
import { MOCK_PRODUCTS } from '../data/products';
import { HomeSection } from '../components/PageManager';
import { PosterWall } from '../components/PosterWall';

const ParallaxWrapper = React.memo(({ children, index }: { children: React.ReactNode, index: number, key?: React.Key }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start start"]
  });
  
  const [cols, setCols] = useState(3);
  
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) setCols(1);
      else if (window.innerWidth < 1024) setCols(2);
      else setCols(3);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const colIndex = cols === 1 ? 0 : index % cols;
  
  let yValues = [0, 0, 0];
  
  if (cols === 3) {
    if (colIndex === 1) {
      // Middle column: no offset, scroll normally
      yValues = [0, 0, 0];
    } else {
      // Side columns: starts lower (positive offset)
      yValues = [200, 80, 0];
    }
  } else if (cols === 2) {
    if (colIndex === 1) {
      yValues = [200, 80, 0];
    } else {
      yValues = [0, 0, 0];
    }
  }
  
  // Map scroll progress:
  // 0: Element just entering viewport from bottom
  // 0.5: Element top reaches viewport center
  // 1: Element top reaches viewport top -> Zero offset (level)
  const y = useTransform(scrollYProgress, [0, 0.5, 1], yValues, {
    ease: [
      cubicBezier(0.42, 0, 1, 1), // ease-in for first half (slow -> fast)
      cubicBezier(0, 0, 0.58, 1)  // ease-out for second half (fast -> slow)
    ]
  });
  
  return (
    <motion.div ref={ref} style={{ y }} className="h-full">
      {children}
    </motion.div>
  );
});

const RotateCell = React.memo(({ products, index }: { products: Product[], index: number }) => {
  const [shuffled] = useState(() => [...products].sort(() => Math.random() - 0.5));
  
  const rotationCountRef = useRef(0);
  
  const [rotation, setRotation] = useState(0);
  const [sideAIdx, setSideAIdx] = useState(0);
  const [sideBIdx, setSideBIdx] = useState(1 % shuffled.length);
  const [underIdx, setUnderIdx] = useState(2 % shuffled.length);
  
  const [visibleSide, setVisibleSide] = useState<'A' | 'B'>('A');
  const [origin, setOrigin] = useState('origin-top-left');
  const [wrapperZ, setWrapperZ] = useState(20);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (!shuffled.length) return;

    const phase = (index * 137) % 19;
    const baseDelay = phase * 1200;
    const cycleDuration = 19 * 1200;

    let interval: NodeJS.Timeout;
    let timeout1: NodeJS.Timeout;
    let timeout2: NodeJS.Timeout;
    
    const timer = setTimeout(() => {
      const triggerAnimation = () => {
        // Skip if tab is not visible
        if (document.hidden) return;

        const currentCount = rotationCountRef.current;
        const nextCount = currentCount + 1;
        rotationCountRef.current = nextCount;
        
        const isNextSideB = nextCount % 2 === 1;
        
        const newUnderIdx = Math.floor(Math.random() * shuffled.length);
        const newNextSideIdx = Math.floor(Math.random() * shuffled.length);
        
        setUnderIdx(newUnderIdx);
        if (isNextSideB) {
          setSideBIdx(newNextSideIdx);
        } else {
          setSideAIdx(newNextSideIdx);
        }
        
        const origins = ['origin-top-left', 'origin-top-right', 'origin-bottom-left', 'origin-bottom-right'];
        setOrigin(origins[Math.floor(Math.random() * 4)]);

        setIsAnimating(true);
        setWrapperZ(10);
        setRotation(nextCount * 180);

        timeout1 = setTimeout(() => {
          setVisibleSide(isNextSideB ? 'B' : 'A');
          setWrapperZ(30);
        }, 750);

        timeout2 = setTimeout(() => {
          setIsAnimating(false);
          setWrapperZ(20);
        }, 1500);
      };
      
      triggerAnimation();
      interval = setInterval(triggerAnimation, cycleDuration);
    }, baseDelay + Math.random() * 500);
    
    return () => {
      clearTimeout(timer);
      if (interval) clearInterval(interval);
      if (timeout1) clearTimeout(timeout1);
      if (timeout2) clearTimeout(timeout2);
    };
  }, [shuffled.length, index]);

  if (!shuffled.length) return null;

  const baseZIndex = 10000 - index;
  const currentZIndex = baseZIndex + wrapperZ * 100;

  return (
    <div 
      className="relative w-full bg-[#0a0f14] pt-[100%]" 
      style={{ zIndex: currentZIndex }}
    >
      <img
        src={shuffled[underIdx].imageUrl}
        alt="Under"
        className="absolute inset-0 w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
      
      <motion.div
        className={`absolute inset-0 ${origin} ${isAnimating ? 'shadow-2xl' : ''}`}
        initial={false}
        animate={{ rotateZ: rotation }}
        transition={{ duration: 1.5, ease: [0.68, -0.55, 0.32, 1.55] }}
      >
        <img
          src={shuffled[sideAIdx].imageUrl}
          alt="Side A"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: visibleSide === 'A' ? 1 : 0 }}
          referrerPolicy="no-referrer"
        />
        
        <img
          src={shuffled[sideBIdx].imageUrl}
          alt="Side B"
          className="absolute inset-0 w-full h-full object-cover rotate-180"
          style={{ opacity: visibleSide === 'B' ? 1 : 0 }}
          referrerPolicy="no-referrer"
        />
      </motion.div>
    </div>
  );
});

const DefaultCell = React.memo(({ products, effect = 'peel', index = 0 }: { products: Product[], effect?: 'peel' | 'ladder', index?: number }) => {
  const [shuffled] = useState(() => [...products].sort(() => Math.random() - 0.5));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (!shuffled.length) return;

    const phase = (index * 137) % 19;
    const baseDelay = phase * 1200;
    const cycleDuration = 19 * 1200;

    let interval: NodeJS.Timeout;
    let animTimeout: NodeJS.Timeout;
    
    const timer = setTimeout(() => {
      const triggerAnimation = () => {
        // Skip if tab is not visible
        if (document.hidden) return;

        setCurrentIndex((prev) => (prev + 1) % shuffled.length);
        setIsAnimating(true);
        if (animTimeout) clearTimeout(animTimeout);
        animTimeout = setTimeout(() => setIsAnimating(false), 3500);
      };
      
      triggerAnimation();
      interval = setInterval(triggerAnimation, cycleDuration);
    }, baseDelay + Math.random() * 500);
    
    return () => {
      clearTimeout(timer);
      if (interval) clearInterval(interval);
      if (animTimeout) clearTimeout(animTimeout);
    };
  }, [shuffled.length, index]);

  if (!shuffled.length) return null;

  const getOriginClass = () => {
    switch (effect) {
      case 'ladder': return 'origin-bottom';
      case 'peel':
      default: return 'origin-bottom';
    }
  };

  const cellVariants = {
    initial: { zIndex: 10, rotateX: 0, y: 0, rotateZ: 0, opacity: 1, transformOrigin: "50% 100%" },
    animate: { zIndex: 10, rotateX: 0, y: 0, rotateZ: 0, opacity: 1, transformOrigin: "50% 100%", transition: { duration: 0 } },
    exit: (effect: string) => {
      if (effect === 'ladder') {
        const flips = 6;
        const durationPerFlip = 0.4;
        const totalDuration = flips * durationPerFlip;
        
        const times = [0];
        const rotateX = [0];
        const transformOrigin = ["50% 100%"];
        const y = ["0%"];
        const easings = [];

        for (let i = 0; i < flips; i++) {
          const endTime = (i + 1) / flips;
          const endRot = -(i + 1) * 180;
          const origin = i % 2 === 0 ? "50% 100%" : "50% 0%";
          const yVal = `${Math.floor((i + 1) / 2) * 200}%`;

          times.push(endTime);
          rotateX.push(endRot);
          transformOrigin.push(origin);
          y.push(yVal);
          easings.push("linear");

          if (i < flips - 1) {
            const nextOrigin = (i + 1) % 2 === 0 ? "50% 100%" : "50% 0%";
            const nextYVal = `${Math.floor((i + 2) / 2) * 200}%`;
            
            times.push(endTime);
            rotateX.push(endRot);
            transformOrigin.push(nextOrigin);
            y.push(nextYVal);
            easings.push("linear");
          }
        }

        return {
          y,
          rotateX,
          transformOrigin,
          opacity: 1,
          zIndex: 999,
          transition: {
            duration: totalDuration,
            times,
            ease: easings
          }
        };
      }
      const randomDuration = 1 + Math.random(); // 1 to 2 seconds
      return {
        y: '150%',
        rotateZ: Math.random() > 0.5 ? 20 : -20,
        opacity: 0,
        zIndex: 999,
        transition: {
          duration: randomDuration,
          ease: "easeIn",
          opacity: { delay: randomDuration * 0.75, duration: randomDuration * 0.25, ease: "linear" }
        }
      };
    }
  };

  const baseZIndex = 10000 - index;
  const currentZIndex = isAnimating ? baseZIndex + 10000 : baseZIndex;

  return (
    <div className="relative w-full bg-[#0a0f14] pt-[100%]" style={{ perspective: '1000px', zIndex: currentZIndex }}>
      <AnimatePresence custom={effect}>
        <motion.div
          key={currentIndex}
          custom={effect}
          variants={cellVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={`absolute inset-0 ${getOriginClass()}`}
        >
          <img
            src={shuffled[currentIndex].imageUrl}
            alt={shuffled[currentIndex].title}
            className="absolute inset-0 w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
});

const PosterCell = React.memo(({ products, effect = 'peel', index = 0, total = 1 }: { key?: React.Key, products: Product[], effect?: 'peel' | 'rotate' | 'ladder', index?: number, total?: number }) => {
  if (effect === 'rotate') {
    return <RotateCell products={products} index={index} />;
  }
  return <DefaultCell products={products} effect={effect} index={index} />;
});

const HeroSection = React.memo(({ section, products }: { section?: HomeSection, products: Product[] }) => {
  const title = section ? section.title : "THE CLOISONNÉ ENAMEL\nCOASTER COLLECTION";
  
  const displayProducts = useMemo(() => {
    if (section && section.productIds && section.productIds.length > 0) {
      return section.productIds
        .map(id => products.find(p => p.id === id))
        .filter(Boolean) as Product[];
    }
    return MOCK_PRODUCTS;
  }, [section, products]);
  
  const wallProducts = displayProducts;

  return (
    <div key={section?.id || 'default-hero'} className="relative min-h-[80vh] md:min-h-screen bg-[#0a0f14] flex flex-col items-center justify-center overflow-hidden border-b border-gold-600/20">
      {/* Poster Wall Background */}
      {section?.posterEffect === 'rotate' ? (
        <PosterWall products={wallProducts} total={120} />
      ) : (
        <div className="absolute inset-0 z-0 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-0 opacity-40 content-start">
          {Array.from({ length: 120 }).map((_, idx) => (
            <PosterCell key={idx} index={idx} total={120} products={wallProducts} effect={section?.posterEffect || 'peel'} />
          ))}
        </div>
      )}

      {/* Dark Overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0f14]/90 via-[#0a0f14]/40 to-[#0a0f14]/90 z-0 pointer-events-none"></div>
      
      <div className="relative z-10 text-center px-4 py-20 pointer-events-none">
        <p className="text-gold-500 text-sm md:text-base tracking-[0.2em] uppercase mb-4 font-medium drop-shadow-lg">
          Enamel Artisans | World-Famous Patterns
        </p>
        <h1 className="text-[#e2c992] text-4xl md:text-5xl lg:text-7xl font-['EB_Garamond'] font-[800] tracking-wide leading-tight max-w-4xl mx-auto whitespace-pre-line drop-shadow-2xl">
          {title}
        </h1>
      </div>
    </div>
  );
});

export function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sections, setSections] = useState<HomeSection[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const pQuery = query(collection(db, 'products'), limit(50));
        const [pSnapshot, sSnapshot] = await Promise.all([
          getDocs(pQuery),
          getDocs(query(collection(db, 'home_sections'), orderBy('order', 'asc')))
        ]);
        
        if (pSnapshot.empty) {
          setProducts(MOCK_PRODUCTS);
        } else {
          const fetchedProducts = pSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Product[];
          setProducts(fetchedProducts);
        }

        const fetchedSections = sSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as HomeSection[];
        setSections(fetchedSections);

      } catch (error) {
        console.error("Error fetching data:", error);
        setProducts(MOCK_PRODUCTS);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const heroProducts = useMemo(() => {
    const combined = [...products, ...MOCK_PRODUCTS];
    const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
    return unique.slice(0, 5);
  }, [products]);

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category));
    return ['All', ...Array.from(cats)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const renderAllProducts = (section?: HomeSection) => {
    const title = section ? section.title : "Gallery";
    return (
      <div key={section?.id || 'default-gallery'} className="w-full mx-auto px-7 sm:px-11 lg:px-14 mt-24">
        <div className="flex flex-col items-center mb-16">
          <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4 tracking-widest uppercase">{title}</h2>
          <div className="w-24 h-px bg-gold-500/50 mb-8"></div>
          
          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-6 w-full max-w-3xl justify-center">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                type="text"
                placeholder="Search collection..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 bg-dark-800 border border-bronze-800 text-gray-200 focus:outline-none focus:border-gold-500 w-full transition-colors font-light text-sm"
              />
            </div>
            
            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 text-xs uppercase tracking-widest transition-colors ${
                    selectedCategory === category 
                      ? 'text-gold-500 border-b border-gold-500' 
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 sm:gap-x-11 lg:gap-x-14 gap-y-[66px] pb-[66px]">
            {Array.from({ length: 6 }).map((_, i) => (
              <ParallaxWrapper key={i} index={i}>
                <ProductSkeleton />
              </ParallaxWrapper>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 sm:gap-x-11 lg:gap-x-14 gap-y-[66px] pb-[66px]">
            {filteredProducts.map((product, index) => (
              <ParallaxWrapper key={product.id} index={index}>
                <ProductCard product={product} hidePrice={true} />
              </ParallaxWrapper>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-gray-500 font-serif text-xl">No pieces found matching your criteria.</p>
            <button 
              onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
              className="mt-6 text-gold-500 text-sm uppercase tracking-widest hover:text-gold-400"
            >
              View Full Collection
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderFeaturedProducts = (section: HomeSection) => {
    let displayProducts: Product[] = [];
    if (section.productIds && section.productIds.length > 0) {
      displayProducts = section.productIds
        .map(id => products.find(p => p.id === id))
        .filter(Boolean) as Product[];
    }

    if (displayProducts.length === 0) return null;

    return (
      <div key={section.id} className="w-full mx-auto px-7 sm:px-11 lg:px-14 mt-24">
        <div className="flex flex-col items-center mb-16">
          <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4 tracking-widest uppercase">{section.title}</h2>
          <div className="w-24 h-px bg-gold-500/50 mb-8"></div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 sm:gap-x-11 lg:gap-x-14 gap-y-[66px] pb-[66px]">
          {displayProducts.map((product, index) => (
            <ParallaxWrapper key={product.id} index={index}>
              <ProductCard product={product} hidePrice={true} />
            </ParallaxWrapper>
          ))}
        </div>
      </div>
    );
  };

  const renderTextBlock = (section: HomeSection) => (
    <div key={section.id} className="max-w-4xl mx-auto px-7 sm:px-11 lg:px-14 mt-24 text-center">
      {section.subtitle && (
        <p className="text-gold-500 text-sm tracking-[0.2em] uppercase mb-4 font-medium">{section.subtitle}</p>
      )}
      <h2 className="text-3xl md:text-4xl font-serif font-bold text-gray-100 mb-8 tracking-wide">{section.title}</h2>
      <div className="w-24 h-px bg-gold-500/50 mx-auto mb-8"></div>
      {section.content && (
        <p className="text-gray-400 text-lg leading-relaxed mb-10 whitespace-pre-line">{section.content}</p>
      )}
      {section.buttonText && section.buttonLink && (
        <a 
          href={section.buttonLink}
          className="inline-block bg-transparent border border-gold-500 text-gold-500 px-8 py-3 uppercase tracking-widest text-sm hover:bg-gold-500 hover:text-dark-900 transition-colors"
        >
          {section.buttonText}
        </a>
      )}
    </div>
  );

  const renderImageBanner = (section: HomeSection) => (
    <div key={section.id} className="relative w-full h-[60vh] mt-24 flex items-center justify-center overflow-hidden">
      {section.imageUrl && (
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${section.imageUrl})` }}
        />
      )}
      <div className="absolute inset-0 bg-dark-900/60" />
      <div className="relative z-10 text-center px-4 max-w-3xl">
        {section.subtitle && (
          <p className="text-gold-500 text-sm tracking-[0.2em] uppercase mb-4 font-medium">{section.subtitle}</p>
        )}
        <h2 className="text-4xl md:text-5xl font-serif font-bold text-white mb-8 tracking-wide">{section.title}</h2>
        {section.buttonText && section.buttonLink && (
          <a 
            href={section.buttonLink}
            className="inline-block bg-gold-500 text-dark-900 px-8 py-3 uppercase tracking-widest text-sm hover:bg-gold-400 transition-colors"
          >
            {section.buttonText}
          </a>
        )}
      </div>
    </div>
  );

  const renderNewsletter = (section: HomeSection) => (
    <div key={section.id} className="max-w-4xl mx-auto px-7 sm:px-11 lg:px-14 mt-24">
      <div className="bg-dark-800 border border-bronze-800/50 rounded-2xl p-8 md:p-16 text-center shadow-2xl">
        <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4 tracking-wide">{section.title}</h2>
        {section.subtitle && (
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">{section.subtitle}</p>
        )}
        <form className="flex flex-col sm:flex-row gap-4 max-w-xl mx-auto" onSubmit={e => e.preventDefault()}>
          <input 
            type="email" 
            placeholder="Enter your email address" 
            className="flex-grow bg-dark-900 border border-bronze-800 rounded px-6 py-3 text-gray-200 focus:outline-none focus:border-gold-500 transition-colors"
            required
          />
          <button 
            type="submit"
            className="bg-gold-500 text-dark-900 px-8 py-3 uppercase tracking-widest text-sm font-medium hover:bg-gold-400 transition-colors whitespace-nowrap"
          >
            Subscribe
          </button>
        </form>
      </div>
    </div>
  );

  const renderTestimonials = (section: HomeSection) => (
    <div key={section.id} className="w-full mx-auto px-7 sm:px-11 lg:px-14 mt-24">
      <div className="flex flex-col items-center mb-16">
        <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4 tracking-widest uppercase">{section.title}</h2>
        <div className="w-24 h-px bg-gold-500/50 mb-8"></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-7 sm:gap-11 lg:gap-14">
        {[
          { quote: "The craftsmanship is unparalleled. Each coaster is a miniature work of art that elevates my dining experience.", author: "Eleanor V.", role: "Art Collector" },
          { quote: "I gifted a set to my clients, and they were absolutely blown away by the intricate details and vibrant colors.", author: "James M.", role: "Interior Designer" },
          { quote: "A perfect blend of traditional technique and modern aesthetics. These are heirloom pieces.", author: "Sophia L.", role: "Design Enthusiast" }
        ].map((testimonial, i) => (
          <div key={i} className="bg-dark-800 border border-bronze-800/30 p-8 rounded-xl relative">
            <div className="text-gold-500 text-4xl font-serif absolute top-4 left-4 opacity-20">"</div>
            <p className="text-gray-300 italic mb-6 relative z-10">"{testimonial.quote}"</p>
            <div>
              <p className="text-gray-100 font-medium">{testimonial.author}</p>
              <p className="text-gold-500 text-xs uppercase tracking-widest mt-1">{testimonial.role}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderFaq = (section: HomeSection) => (
    <div key={section.id} className="max-w-3xl mx-auto px-7 sm:px-11 lg:px-14 mt-24">
      <div className="flex flex-col items-center mb-12">
        <h2 className="text-3xl font-serif font-bold text-gray-100 mb-4 tracking-widest uppercase">{section.title}</h2>
        <div className="w-24 h-px bg-gold-500/50 mb-8"></div>
      </div>
      <div className="space-y-4">
        {[
          { q: "How are the coasters made?", a: "Each coaster is handcrafted using the traditional Cloisonné technique, involving intricate wirework and multiple firings of colored enamel." },
          { q: "Are they heat resistant?", a: "Yes, the enamel is fired at high temperatures, making them highly resistant to heat from hot beverages." },
          { q: "How do I care for my coasters?", a: "Simply wipe them with a soft, damp cloth. Avoid using abrasive cleaners or placing them in a dishwasher." }
        ].map((faq, i) => (
          <div key={i} className="bg-dark-800 border border-bronze-800/30 p-6 rounded-xl">
            <h3 className="text-lg font-medium text-gold-500 mb-2">{faq.q}</h3>
            <p className="text-gray-400">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const activeSections = sections.filter(s => s.isActive);

  return (
    <div className="min-h-screen bg-dark-900 pb-20">
      {activeSections.length === 0 ? (
        <>
          <HeroSection products={products} />
          {renderAllProducts()}
        </>
      ) : (
        activeSections.map(section => {
          if (section.type === 'hero') return <HeroSection key={section.id} section={section} products={products} />;
          if (section.type === 'all_products') return renderAllProducts(section);
          if (section.type === 'featured_products') return renderFeaturedProducts(section);
          if (section.type === 'text_block') return renderTextBlock(section);
          if (section.type === 'image_banner') return renderImageBanner(section);
          if (section.type === 'newsletter') return renderNewsletter(section);
          if (section.type === 'testimonials') return renderTestimonials(section);
          if (section.type === 'faq') return renderFaq(section);
          return null;
        })
      )}
    </div>
  );
}
