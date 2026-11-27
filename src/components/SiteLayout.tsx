import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { Navbar } from './Navbar';
import { ScrollManager } from './ScrollManager';
import { Footer } from '../sections/Footer';
import { LoadingRows } from './shop/Feedback';

export function SiteLayout() {
  return (
    <>
      <ScrollManager />
      <Navbar />
      <main id="main">
        <Suspense
          fallback={
            <div className="container page-section">
              <LoadingRows />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
