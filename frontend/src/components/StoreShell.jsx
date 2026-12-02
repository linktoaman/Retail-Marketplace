import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router';

import { routes } from '../routes.js';

export default function StoreShell({ children, cartUnitCount = 0n }) {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const mainRef = useRef(null);

  useEffect(() => {
    const heading = mainRef.current?.querySelector('h1');
    if (!heading) {
      return;
    }

    document.title = `${heading.textContent} | Laptop Store`;
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      heading.tabIndex = -1;
      heading.focus();
    }
  }, [pathname]);

  return (
    <>
      <a className="skip-link button" href="#store-content">Skip to content</a>
      <header className="store-header">
        <div className="container store-header-content">
          <Link className="store-brand" to={routes.home}>Laptop Store</Link>
          <nav className="store-nav" aria-label="Store">
            <NavLink className="store-nav-link" to={routes.home} end>Laptops</NavLink>
            <NavLink
              className="store-nav-link"
              to={routes.cart}
              end
              aria-label={`Cart, ${cartUnitCount} ${cartUnitCount === 1n ? 'item' : 'items'}`}
            >
              Cart <span className="store-cart-count" aria-hidden="true">{cartUnitCount}</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main ref={mainRef} className="container store-main" id="store-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="store-footer">
        <div className="container">Prototype storefront · No real orders or payments</div>
      </footer>
    </>
  );
}
