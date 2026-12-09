import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { PageHeader } from '../components/shop/Feedback';
import { useCopy } from '../hooks/useCopy';

export default function NotFoundPage() {
  const { t } = useCopy();
  return (
    <div className="container page-section">
      <PageHeader eyebrow="404" title={t.common.notFoundTitle}>
        <p>{t.common.notFoundBody}</p>
      </PageHeader>
      <Link
        viewTransition
        to="/"
        className={buttonVariants({ className: 'button button-dark' })}
      >
        {t.common.home}
        <ArrowUpRight className="size-4" />
      </Link>
    </div>
  );
}
