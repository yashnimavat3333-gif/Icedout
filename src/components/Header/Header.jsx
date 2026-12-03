import { Menu, Search, ShoppingBag, User, X, LogOut, ChevronDown } from "lucide-react";
import { OrnamentGarland, Snowflake, Star } from "../ChristmasGraphics";
import { SaleOfferBar } from "../SaleOffer";
import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import authService from "../../appwrite/auth";
import productService from "../../appwrite/config";
import conf from "../../conf/conf";
import { Client, Databases, Query } from "appwrite";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [mobileShopExpanded, setMobileShopExpanded] = useState(false);
  const location = useLocation();

  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const menuRef = useRef(null);
  const shopDropdownRef = useRef(null);
  const shopTimeoutRef = useRef(null);

  const navigate = useNavigate();
  const DATABASE_ID = conf.appwriteDatabaseId;
  const COLLECTION_ID = conf.appwriteProductCollectionId;

  const colors = {
    darkGreen: "#0b2706",
    lightGreen: "#afd494",
    mediumGreen: "#1a893a",
    white: "#ffffff",
  };

  // Appwrite client (kept for search usage)
  const client = new Client();
  client.setEndpoint(conf.appwriteUrl).setProject(conf.appwriteProjectId);
  const databases = new Databases(client);

  // Fetch current user once
  useEffect(() => {
    let mounted = true;
    authService
      .getCurrentUser()
      .then((userData) => {
        if (!mounted) return;
        setUser(userData);
      })
      .catch(() => {
        if (!mounted) return;
        setUser(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch categories for the Shop dropdown
  useEffect(() => {
    let mounted = true;
    productService
      .listCategories()
      .then((res) => {
        if (mounted && res?.documents) setCategories(res.documents);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setIsShopOpen(false);
    setMobileShopExpanded(false);
    setIsMenuOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname]);

  // Close on outside click (robust)
  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (isSearchOpen) {
        const inDesktop = desktopSearchRef.current?.contains(e.target);
        const inMobile = mobileSearchRef.current?.contains(e.target);
        if (!inDesktop && !inMobile) {
          setIsSearchOpen(false);
        }
      }

      if (
        isMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setIsMenuOpen(false);
      }

      if (
        isShopOpen &&
        shopDropdownRef.current &&
        !shopDropdownRef.current.contains(e.target)
      ) {
        setIsShopOpen(false);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsMenuOpen(false);
        setIsShopOpen(false);
      }
    };

    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isSearchOpen, isMenuOpen, isShopOpen]);

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTION_ID,
        [
          Query.or([
            Query.startsWith("name", q),
            Query.startsWith("categories", q),
            Query.startsWith("type", q),
          ]),
        ]
      );

      navigate(`/search?q=${encodeURIComponent(q)}`, {
        state: { results: response.documents },
      });
      setIsSearchOpen(false);
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setUser(null);
      // keep user on same page but you can also navigate to home/login if desired
      navigate("/");
    } catch (e) {
      console.error(e);
    }
  };

  // When clicking on the user area: go to /profile if logged in, otherwise /login
  const handleAccountClick = () => {
    if (user) navigate("/profile");
    else navigate("/login");
  };

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: "Collections", path: "/collections" },
    { name: "About", path: "/about" },
    { name: "Reviews", path: "/reviews" },
    { name: "Contact", path: "/contact" },
  ];

  // helper to extract first name safely
  const firstName = (u) => {
    if (!u) return null;
    const n = u.name || u.displayName || u.email || "";
    return n.split?.(" ")[0] || n;
  };

  return (
    <>
      <header
        className="w-full bg-white sticky top-0 z-50 border-b">
        {/* CLS Fix: Reserve fixed height for announcement bar to prevent layout shift */}
        <div 
          style={{ 
            backgroundColor: '#0c2418', 
            color: '#f6ead0',
            textAlign: 'center', 
            padding: '10px', 
            fontWeight: 'bold',
            // CLS Fix: Reserve explicit height to prevent layout shift
            minHeight: '2.5rem',
            height: '2.5rem',
            lineHeight: '1.25rem',
            // Ensure text doesn't cause reflow
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            position: 'relative'
          }}
        >
          <span className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex" aria-hidden="true">
            <Snowflake className="h-4 w-4" />
          </span>
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 sm:inline-flex" aria-hidden="true">
            <Star className="xmas-twinkle h-3.5 w-3.5" color="#f6ead0" />
            <Snowflake className="h-4 w-4" />
          </span>
          CHRISTMAS GIFTING  /  FREE EARRINGS WITH EVERY ORDER  /  WORLDWIDE SHIPPING
        </div>
        <OrnamentGarland />
        <SaleOfferBar />
        
     
        {/* Desktop Header */}
        <div className="hidden lg:block">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between relative h-[84px]">
            <Link to="/" className="flex items-center group">
              <img
                src="https://fra.cloud.appwrite.io/v1/storage/buckets/6876009e002e889ffa51/files/687a764a0016b0c7a149/view?project=6875fd9e000f3ec8a910"
                className="h-[4.5rem]"
                alt="Logo"
              />
            </Link>

            <nav className="flex space-x-6">
              {navItems.map((item) =>
                item.name === "Shop" ? (
                  <div
                    key={item.path}
                    className="relative"
                    ref={shopDropdownRef}
                    onMouseEnter={() => {
                      clearTimeout(shopTimeoutRef.current);
                      setIsShopOpen(true);
                    }}
                    onMouseLeave={() => {
                      shopTimeoutRef.current = setTimeout(() => setIsShopOpen(false), 200);
                    }}
                  >
                    <button
                      className="text-sm font-medium tracking-wide transition-colors duration-200 flex items-center gap-1"
                      style={{
                        color: location.pathname.startsWith("/shop") || location.pathname.startsWith("/category")
                          ? colors.mediumGreen
                          : colors.darkGreen,
                      }}
                      onClick={() => navigate("/shop")}
                    >
                      Shop
                      <ChevronDown
                        className="w-3.5 h-3.5 transition-transform duration-200"
                        style={{ transform: isShopOpen ? "rotate(180deg)" : "rotate(0)" }}
                      />
                    </button>

                    {isShopOpen && (
                      <div
                        className="absolute top-full left-1/2 -translate-x-1/2 pt-3"
                        style={{ minWidth: "220px" }}
                      >
                        <div
                          className="bg-white rounded-xl shadow-xl border border-gray-100 py-2 overflow-hidden"
                          style={{ animation: "shopDropdownIn 0.2s ease-out" }}
                        >
                          <Link
                            to="/shop"
                            className="flex items-center px-5 py-2.5 text-sm font-medium transition-colors hover:bg-gray-50"
                            style={{ color: colors.darkGreen }}
                          >
                            View All Products
                          </Link>

                          {categories.length > 0 && (
                            <div className="mx-4 my-1 border-t border-gray-100" />
                          )}

                          {categories.map((cat) => (
                            <Link
                              key={cat.$id}
                              to={`/category/${encodeURIComponent(cat.name.toLowerCase())}`}
                              className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:bg-gray-50 group"
                              style={{ color: colors.darkGreen }}
                            >
                              {cat.image && (
                                <img
                                  src={cat.image}
                                  alt=""
                                  className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                                  loading="lazy"
                                />
                              )}
                              <span className="group-hover:translate-x-0.5 transition-transform duration-150">
                                {cat.name}
                              </span>
                            </Link>
                          ))}

                          {categories.length > 0 && (
                            <>
                              <div className="mx-4 my-1 border-t border-gray-100" />
                              <Link
                                to="/collections"
                                className="flex items-center px-5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors hover:bg-gray-50"
                                style={{ color: colors.mediumGreen }}
                              >
                                Browse All Collections
                              </Link>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className="text-sm font-medium tracking-wide transition-colors duration-200"
                    style={({ isActive }) => ({
                      color: isActive ? colors.mediumGreen : colors.darkGreen,
                    })}
                  >
                    {item.name}
                  </NavLink>
                )
              )}
            </nav>

            <div className="flex items-center space-x-6">
              <button
                onClick={() => setIsSearchOpen((v) => !v)}
                aria-label="Open search"
                style={{ color: colors.darkGreen }}
                data-search-trigger
              >
                <Search className="w-5 h-5 hover:text-[#1a893a]" />
              </button>

              {/* Account area: show name and navigate to /profile when logged in */}
              {user ? (
                <div className="flex items-center space-x-3 text-sm font-medium">
                  <button
                    onClick={handleAccountClick}
                    title="My profile"
                    className="text-sm text-gray-800 hover:text-[#1a893a] flex items-center gap-2"
                    aria-label="Open profile"
                  >
                    <User className="w-5 h-5" />
                    <span style={{ color: colors.darkGreen }}>
                      Hi, {firstName(user)}
                    </span>
                  </button>

                  <button onClick={handleLogout} title="Logout">
                    <LogOut className="w-5 h-5 text-red-600 hover:text-red-800" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAccountClick}
                  aria-label="Account"
                  className="flex items-center"
                >
                  <User className="w-5 h-5 hover:text-[#1a893a]" />
                </button>
              )}

              <Link to="/cart" className="relative" aria-label="Cart">
                <ShoppingBag className="w-5 h-5 hover:text-[#1a893a]" />
              </Link>
            </div>

            {isSearchOpen && (
              <div
                className="absolute inset-0 w-full h-full bg-white flex items-center justify-center px-6 z-50"
                ref={desktopSearchRef}
                onMouseDown={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="Search overlay"
              >
                <form
                  onSubmit={handleSearch}
                  className="w-full max-w-2xl relative"
                >
                  <input
                    type="text"
                    placeholder="Search products..."
                    className="w-full text-lg outline-none border-b py-3 pr-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="absolute right-0 top-3"
                    style={{ color: colors.mediumGreen }}
                    aria-label="Submit search"
                  >
                    <Search className="w-6 h-6" />
                  </button>
                </form>
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="absolute right-6 top-6"
                  aria-label="Close search"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Header */}
        <div className="lg:hidden">
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsMenuOpen((v) => !v)}
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
              <Link to="/">
                <img
                  src="https://fra.cloud.appwrite.io/v1/storage/buckets/6876009e002e889ffa51/files/687a764a0016b0c7a149/view?project=6875fd9e000f3ec8a910"
                  className="h-[3rem]"
                  alt="Logo"
                />
              </Link>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsSearchOpen((v) => !v)}
                aria-label="Open search"
              >
                <Search className="w-5 h-5" />
              </button>

              <Link to="/cart" className="relative" aria-label="Cart">
                <ShoppingBag className="w-5 h-5" />
              </Link>
            </div>
          </div>

          {/* Mobile-only quick nav bar */}
          <nav className="px-4 pt-1 pb-1">
            <div className="flex justify-center gap-6 text-sm font-medium">
              <button
                onClick={() => setIsShopOpen((v) => !v)}
                className="flex items-center gap-1"
                style={{ color: colors.darkGreen }}
              >
                Shop
                <ChevronDown
                  className="w-3.5 h-3.5 transition-transform duration-200"
                  style={{ transform: isShopOpen ? "rotate(180deg)" : "rotate(0)" }}
                />
              </button>
              <Link
                to="/collections"
                style={{ color: colors.darkGreen }}
              >
                Collections
              </Link>
            </div>

            {isShopOpen && (
              <div
                className="mt-2 bg-white rounded-xl shadow-lg border border-gray-100 py-2 mx-auto max-w-sm overflow-hidden"
                style={{ animation: "shopDropdownIn 0.2s ease-out" }}
              >
                <Link
                  to="/shop"
                  className="block px-5 py-2.5 text-sm font-medium transition-colors hover:bg-gray-50"
                  style={{ color: colors.darkGreen }}
                >
                  View All Products
                </Link>

                {categories.length > 0 && (
                  <div className="mx-4 my-1 border-t border-gray-100" />
                )}

                {categories.map((cat) => (
                  <Link
                    key={cat.$id}
                    to={`/category/${encodeURIComponent(cat.name.toLowerCase())}`}
                    className="flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:bg-gray-50"
                    style={{ color: colors.darkGreen }}
                  >
                    {cat.image && (
                      <img
                        src={cat.image}
                        alt=""
                        className="w-7 h-7 rounded-lg object-cover flex-shrink-0"
                        loading="lazy"
                      />
                    )}
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </nav>

          {isSearchOpen && (
            <div
              className="absolute top-0 left-0 w-full bg-white shadow-md z-50 border-b"
              ref={mobileSearchRef}
              onMouseDown={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Search bar"
            >
              <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                <form
                  onSubmit={handleSearch}
                  className="flex-grow relative max-w-3xl"
                >
                  <input
                    type="text"
                    placeholder="Search for products..."
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 pr-10 text-base focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-green-700"
                    aria-label="Submit search"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                </form>
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="ml-4 text-gray-600 hover:text-red-600"
                  title="Close Search"
                  aria-label="Close search"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}

          {isMenuOpen && (
            <div
              className="bg-white px-4 py-6 border-t"
              ref={menuRef}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <nav className="flex flex-col space-y-1">
                {navItems.map((item) =>
                  item.name === "Shop" ? (
                    <div key={item.path}>
                      <button
                        className="w-full flex items-center justify-between py-2 text-base font-medium"
                        style={{
                          color:
                            location.pathname.startsWith("/shop") || location.pathname.startsWith("/category")
                              ? colors.mediumGreen
                              : colors.darkGreen,
                        }}
                        onClick={() => setMobileShopExpanded((v) => !v)}
                      >
                        Shop
                        <ChevronDown
                          className="w-4 h-4 transition-transform duration-200"
                          style={{ transform: mobileShopExpanded ? "rotate(180deg)" : "rotate(0)" }}
                        />
                      </button>

                      {mobileShopExpanded && (
                        <div className="pl-4 pb-2 flex flex-col space-y-1">
                          <Link
                            to="/shop"
                            className="py-2 text-sm font-medium transition-colors"
                            style={{ color: colors.darkGreen }}
                            onClick={() => setIsMenuOpen(false)}
                          >
                            All Products
                          </Link>
                          {categories.map((cat) => (
                            <Link
                              key={cat.$id}
                              to={`/category/${encodeURIComponent(cat.name.toLowerCase())}`}
                              className="flex items-center gap-2.5 py-2 text-sm transition-colors"
                              style={{ color: colors.darkGreen }}
                              onClick={() => setIsMenuOpen(false)}
                            >
                              {cat.image && (
                                <img
                                  src={cat.image}
                                  alt=""
                                  className="w-6 h-6 rounded-md object-cover flex-shrink-0"
                                  loading="lazy"
                                />
                              )}
                              {cat.name}
                            </Link>
                          ))}
                          <Link
                            to="/collections"
                            className="py-2 text-xs font-medium uppercase tracking-wider transition-colors"
                            style={{ color: colors.mediumGreen }}
                            onClick={() => setIsMenuOpen(false)}
                          >
                            Browse All Collections
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className="py-2 text-base"
                      style={({ isActive }) => ({
                        color: isActive ? colors.mediumGreen : colors.darkGreen,
                      })}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.name}
                    </NavLink>
                  )
                )}
              </nav>

              <div
                className="mt-8 pt-6 border-t"
                style={{ borderColor: colors.lightGreen }}
              >
                {user ? (
                  <div className="flex flex-col space-y-2">
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        navigate("/profile");
                      }}
                      className="text-left text-sm font-medium"
                    >
                      Hi, {firstName(user)}
                    </button>

                    <button
                      onClick={handleLogout}
                      className="flex items-center space-x-2 text-red-600 hover:text-red-800 text-sm"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      navigate("/login");
                    }}
                    className="flex items-center space-x-2 text-sm"
                  >
                    <User className="w-5 h-5" />
                    <span>Account</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
};

export default Header;
