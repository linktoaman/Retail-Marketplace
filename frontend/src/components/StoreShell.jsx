import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';

import { routes } from '../routes.js';

export default function StoreShell({ children }) {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const mainRef = useRef(null);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      mainRef.current?.focus();
    }
  }, [pathname]);

  return (
    <>
      <a className="skip-link button" href="#store-content">Skip to content</a>
      <header className="store-header">
        <div className="container">
          <Link className="store-brand" to={routes.home}>Laptop Store</Link>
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
