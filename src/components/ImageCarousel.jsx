import { useNavigate } from "react-router-dom";
import { Holly, Star } from "./ChristmasGraphics";

const ImageCarousel = () => {
  const navigate = useNavigate();
  
  // Vite asset resolution: Public folder assets are served from root
  // Use direct path - Vite serves /public files at root level
  // This works in both dev and production (Vercel/Netlify SPA routing)
  const heroImageSrc = '/img_3084.jpg';

  // Mobile-first: Use optimized image sizes
  // Mobile: 800px width (h-[20rem] = 320px), Desktop: 1920px width (h-[700px])
  const mobileHeight = 320; // 20rem = 320px
  const desktopHeight = 700;
  const mobileWidth = Math.round((mobileHeight * 16) / 9); // ~569px for 16:9
  const desktopWidth = Math.round((desktopHeight * 16) / 9); // ~1244px for 16:9

  // Safe window check for in-app browsers
  const getIsMobile = () => {
    if (typeof window === 'undefined') return false;
    try {
      return window.innerWidth < 768;
    } catch {
      return false;
    }
  };

  // Instant CTA navigation (no delays)
  const handleCTAClick = (e) => {
    e.preventDefault();
    // Use instant navigation - no transitions or delays
    if (typeof navigate === 'function') {
      navigate("/shop", { replace: false });
    } else if (typeof window !== 'undefined' && window.location) {
      window.location.href = '/shop';
    }
  };

  return (
    <div className="w-full mx-auto mt-0 shadow-md overflow-hidden relative">
      {/* Fixed height container - prevents CLS with explicit dimensions */}
      {/* CLS Fix: Reserve space immediately with explicit aspect ratio */}
      <div 
        className="relative w-full hero-container-mobile lg:hero-container-desktop"
        style={{ 
          // Mobile: Use viewport height but reserve space immediately
          minHeight: '100svh',
          height: '100svh',
          // Explicit aspect ratio prevents CLS during image load
          aspectRatio: '16/9',
          // Fallback background color (not black) if image fails to load
          backgroundColor: '#2a2a2a',
          // Reserve space immediately - prevents layout shift
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* CLS Fix: Reserve space for desktop (hidden on mobile) */}
        <div 
          className="hidden lg:block absolute inset-0 pointer-events-none" 
          style={{ 
            height: '700px', 
            aspectRatio: '16/9',
            // Reserve space to prevent CLS
            visibility: 'hidden'
          }} 
          aria-hidden="true"
        />
        
        {/* Hero Image - LCP Element: Fixed dimensions prevent CLS */}
        {/* CLS Fix: Explicit width/height match container aspect ratio */}
        <img
          src={heroImageSrc}
          alt="Premium Timepieces & Fine Jewellery"
          className="w-full h-full object-cover absolute inset-0"
          width={desktopWidth}
          height={desktopHeight}
          loading="eager"
          fetchpriority="high"
          decoding="sync"
          style={{ 
            // CLS Fix: Match container aspect ratio exactly
            aspectRatio: '16/9', 
            objectFit: 'cover',
            // Reserve full container space immediately
            width: '100%',
            height: '100%',
            // Ensure image is visible (not hidden by default)
            opacity: 1,
            zIndex: 1,
            // Ensure image displays even if there are loading issues
            display: 'block',
            visibility: 'visible',
            // Prevent layout shift during load
            position: 'absolute',
            top: 0,
            left: 0
          }}
          onError={(e) => {
            // Try alternative filename variations if first attempt fails
            try {
              const img = e.target;
              if (!img) return;
              
              const attempts = parseInt(img.dataset?.attempts || '0') + 1;
              if (img.dataset) {
                img.dataset.attempts = String(attempts);
              }
              
              // Try different filename variations (case-insensitive fallbacks)
              if (attempts === 1) {
                img.src = '/IMG_3084.JPG';
              } else if (attempts === 2) {
                img.src = '/IMG_3084.jpg';
              } else if (attempts === 3) {
                img.src = '/img_3084.JPG';
              } else {
                // All attempts failed - log for debugging but don't hide image
                console.warn('Hero image failed to load after all attempts');
                // Keep image visible but ensure background is set
                const container = img.closest('.hero-container-mobile, .hero-container-desktop') || img.parentElement;
                if (container && container.style) {
                  container.style.background = 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 50%, #1a1a1a 100%)';
                }
              }
            } catch (error) {
              console.error('Error handling image load failure:', error);
            }
          }}
          onLoad={(e) => {
            // Ensure image is visible when loaded
            try {
              const img = e.target;
              if (img && img.style) {
                img.style.opacity = '1';
                img.style.display = 'block';
              }
            } catch {}
          }}
        />
        
        {/* Hero Content Overlay - CLS Fix: Reserve space for text */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center px-4"
          style={{
            // Lighter gradient overlay to ensure hero image is visible
            backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.3), rgba(0,0,0,0.1), transparent)',
            // CLS Fix: Reserve full container space immediately
            width: '100%',
            height: '100%',
            minHeight: '100%',
            // Ensure overlay is above image but doesn't block it
            zIndex: 2,
            // Ensure overlay doesn't prevent image from showing
            pointerEvents: 'none',
            // Prevent layout shift
            position: 'absolute',
            top: 0,
            left: 0
          }}
        >
          {/* CLS Fix: Reserve space for headline to prevent reflow */}
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#c6a15b]/80 bg-[#0c2418]/80 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-[#f6ead0]">
            <Holly className="h-5 w-5" />
            Christmas gifting
            <Star className="xmas-twinkle h-3.5 w-3.5" color="#f6ead0" />
          </p>
          <h1 
            className="text-2xl md:text-4xl lg:text-5xl font-light text-white text-center mb-4 max-w-4xl"
            style={{
              // CLS Fix: Reserve minimum height to prevent text reflow
              minHeight: '2.5rem',
              lineHeight: '1.25',
              // Reserve space even if text hasn't rendered
              visibility: 'visible',
              // Prevent layout shift during font load
              fontDisplay: 'swap'
            }}
          >
            Iced-Out Watches &amp; Jewellery
          </h1>
          <p className="text-sm md:text-base text-white text-center mb-5 max-w-xl" style={{ pointerEvents: "none", textShadow: "0 1px 8px rgba(0,0,0,0.45)" }}>
            Give a piece they will wear. The earrings come free with every order.
          </p>
          
          {/* CLS Fix: Reserve space for button */}
          <button
            onClick={handleCTAClick}
            className="px-8 py-3 bg-black text-white rounded-md hover:bg-neutral-800 font-medium"
            style={{
              // CLS Fix: Reserve explicit height for button
              minHeight: '3rem',
              height: '3rem',
              cursor: 'pointer',
              touchAction: 'manipulation',
              // Re-enable pointer events for button (overlay has pointerEvents: none)
              pointerEvents: 'auto',
              // Prevent layout shift
              flexShrink: 0
            }}
            aria-label="Shop Christmas gifts"
          >
            Shop Christmas gifts
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCarousel;
