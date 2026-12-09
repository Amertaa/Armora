import { Link, useLocation } from 'react-router';
import logo from '../assets/products/logo.png';

export function Brand({ className = '' }: { className?: string }) {
  const onHome = useLocation().pathname === '/';
  const image = <img src={logo} alt="ARMORA" className="logo" />;
  // In-page anchor on the landing page; a route link everywhere else.
  return onHome ? (
    <a
      href="#home"
      className={`wordmark ${className}`}
      aria-label="ARMORA — Home"
    >
      {image}
    </a>
  ) : (
    <Link
      viewTransition
      to="/"
      className={`wordmark ${className}`}
      aria-label="ARMORA — Home"
    >
      {image}
    </Link>
  );
}
