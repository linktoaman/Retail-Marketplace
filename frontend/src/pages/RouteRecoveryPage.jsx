import { Link } from 'react-router';

import { routes } from '../routes.js';

export default function RouteRecoveryPage() {
  return (
    <div className="page-intro">
      <h1>Page not found</h1>
      <p>We couldn’t find this page. You can return to the laptop catalog.</p>
      <Link className="button" to={routes.home}>Browse laptops</Link>
    </div>
  );
}
