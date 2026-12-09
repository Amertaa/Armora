import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowUp, ArrowUpRight, Camera, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Brand } from '../components/Brand';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { site } from '../data/site';
import { useCopy } from '../hooks/useCopy';

/** In-page anchor on the landing page; a route link to /#id elsewhere. */
function SectionLink({ id, children }: { id: string; children: ReactNode }) {
  const onHome = useLocation().pathname === '/';
  return onHome ? (
    <a href={`#${id}`}>{children}</a>
  ) : (
    <Link viewTransition to={{ pathname: '/', hash: `#${id}` }}>
      {children}
    </Link>
  );
}

export function Footer() {
  const { copy: t, t: shop, language, changeLanguage: onLanguage } = useCopy();
  const onHome = useLocation().pathname === '/';
  const social = [
    { name: 'Instagram', url: site.social.instagram, Icon: Camera },
    { name: 'TikTok', url: site.social.tiktok, Icon: ArrowUpRight },
    {
      name: 'Email',
      url: site.social.email ? `mailto:${site.social.email}` : null,
      Icon: Mail,
    },
  ];
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p className="footer-tagline">Carry a Place.</p>
            <p>{t.footer.line}</p>
          </div>
          <div className="footer-links">
            <span className="tiny-label">{t.footer.navigation}</span>
            <SectionLink id="collection">{t.nav.collection}</SectionLink>
            <SectionLink id="case">{t.nav.case}</SectionLink>
            <SectionLink id="story">{t.nav.story}</SectionLink>
            <SectionLink id="contact">{t.nav.contact}</SectionLink>
            <Link viewTransition to="/shop">
              {shop.nav.shop}
            </Link>
          </div>
          <div className="footer-social">
            <span className="tiny-label">{t.footer.connect}</span>
            {social.map(({ name, url, Icon }) =>
              url ? (
                <a
                  key={name}
                  href={url}
                  target={name === 'Email' ? undefined : '_blank'}
                  rel="noopener noreferrer"
                >
                  <Icon size={16} />
                  {name}
                  <ArrowUpRight size={14} />
                </a>
              ) : (
                <div key={name} className="social-placeholder">
                  <Icon size={16} />
                  <span>{name}</span>
                  <Badge variant="outline">{t.footer.coming}</Badge>
                </div>
              ),
            )}
          </div>
          <a
            className={buttonVariants({
              variant: 'outline',
              size: 'icon',
              className: 'back-top',
            })}
            href={onHome ? '#home' : '#main'}
            aria-label={t.footer.top}
          >
            <ArrowUp className="size-6" strokeWidth={1.4} />
          </a>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} ARMORA. {t.footer.rights}
          </span>
          <span>{t.footer.development}</span>
          <LanguageSwitch
            language={language}
            onChange={onLanguage}
            label={t.nav.language}
          />
        </div>
      </div>
    </footer>
  );
}
