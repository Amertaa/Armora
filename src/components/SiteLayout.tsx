import { Outlet, useNavigation } from 'react-router';
import { Navbar } from './Navbar';
import { ScrollManager } from './ScrollManager';
import { Footer } from '../sections/Footer';
import { LoadingRows } from './shop/Feedback';

/** `loading`: first visit to a lazy page, before its code has arrived. */
export function SiteLayout({ loading = false }: { loading?: boolean }) {
  const busy = useNavigation().state !== 'idle' || loading;
  return (
    <>
      {!loading && <ScrollManager />}
      {/* Appears only when a page switch takes longer than a moment. */}
      <div
        className="route-progress"
        data-active={busy || undefined}
        aria-hidden="true"
      />
      <Navbar />
      <main id="main" aria-busy={busy || undefined}>
        {loading ? (
          <div className="container page-section">
            <LoadingRows />
          </div>
        ) : (
          <Outlet />
        )}
      </main>
      <Footer />
    </>
  );
}
