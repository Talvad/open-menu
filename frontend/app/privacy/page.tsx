import type { Metadata } from 'next';
import Link from 'next/link';
import AppFooter from '@/components/app-footer';
import AppHeader from '@/components/app-header';
import { BrandLockup } from '@/components/brand-mark';

const description =
  'Learn how Open Menu handles merchant accounts, shop and menu content, authentication cookies, browser storage, and third-party services.';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description,
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: 'Privacy Policy · Open Menu',
    description,
    url: '/privacy',
  },
  twitter: {
    title: 'Privacy Policy · Open Menu',
    description,
  },
};

const LAST_UPDATED = 'December 8, 2026';

const sections = [
  {
    id: 'overview',
    number: '01',
    title: 'About Open Menu',
    body: [
      'Open Menu is a multi-tenant digital menu and catalogue platform built for restaurants, cafés, hotels, grocery shops, and local stores. Merchants create a shop profile, organize menu groups and items, and publish a shareable public menu at a custom URL.',
      'This Privacy Policy explains what information is collected when you browse public menus, try the interactive demo, or sign in to manage a shop, and how that information is used and protected.',
    ],
  },
  {
    id: 'information-collected',
    number: '02',
    title: 'Information We Collect',
    items: [
      {
        label: 'Merchant & admin account data',
        text: 'When you sign up or sign in through Amazon Cognito (via email and password or "Continue with Google"), we receive your email address, unique account identifier, and—for Google sign-ins—your Google profile name and email verification status. Passwords for email accounts are handled directly by Amazon Cognito and are never stored in our application database or frontend.',
      },
      {
        label: 'Shop & menu content',
        text: 'Information merchants submit in the Merchant Studio, including shop name, public slug, business type, description, address, phone number, WhatsApp number, currency, time zone, uploaded shop logos and item photos, menu groups, item prices, tags, variants, extras, and scheduled specials.',
      },
      {
        label: 'Moderation & audit records',
        text: 'When shops are created, edited, submitted for review, approved, rejected, or suspended, the platform records audit entries (action, timestamp, and actor identifier) so administrators can review changes and keep the marketplace reliable.',
      },
      {
        label: 'Public menu visitors',
        text: 'Customers browsing a published menu or the demo menu do not need an account. When you build an order estimate on a menu page, your selected items are saved only in your browser via localStorage so your estimate persists across refreshes—they are not sent to Open Menu servers.',
      },
    ],
  },
  {
    id: 'cookies-storage',
    number: '03',
    title: 'Cookies, Local Storage & Telemetry',
    items: [
      {
        label: 'Strictly necessary authentication cookies',
        text: 'Signed-in sessions use httpOnly cookies (om_id, om_access, om_refresh, plus short-lived PKCE/retry cookies om_pkce and om_retry during login) with SameSite=Lax and Secure flags in production. Because they are httpOnly, browser scripts cannot read your tokens. Signing out clears these cookies.',
      },
      {
        label: 'No advertising or cross-site tracking',
        text: 'Open Menu does not run third-party advertising trackers, behavioral profiling pixels, or sell personal data.',
      },
      {
        label: 'Performance & operational logs',
        text: 'Our hosting and CDN providers process standard request metadata (such as IP address, route, and user agent) for security and delivery. When configured, Core Web Vitals measurements (metric name, value, rating, navigation type, and pathname) may be collected without user account identifiers to monitor page speed.',
      },
    ],
  },
  {
    id: 'how-we-use',
    number: '04',
    title: 'How We Use & Share Information',
    items: [
      {
        label: 'Operating the service',
        text: 'To authenticate merchants and administrators, enforce permission scopes, store and display menus, process image uploads, and link Google sign-ins to existing verified email accounts so owners do not lose access to their shop.',
      },
      {
        label: 'Public vs. restricted visibility',
        text: 'Approved shop profiles (including published business contact details, address, WhatsApp number, logo, and visible menu items) are publicly accessible at the shop’s URL and may be indexed by search engines. Shops in pending, rejected, or suspended status are not public and are visible only to the shop owner and platform administrators.',
      },
      {
        label: 'Customer-initiated WhatsApp hand-off',
        text: 'When a visitor taps "Send on WhatsApp" from a menu’s order estimate, the browser opens WhatsApp (wa.me) directly to the shop’s published WhatsApp number with the pre-filled order message. Once you leave Open Menu for WhatsApp, WhatsApp’s own privacy policy applies.',
      },
    ],
  },
  {
    id: 'providers',
    number: '05',
    title: 'Infrastructure & Third-Party Providers',
    body: [
      'Open Menu relies on trusted cloud infrastructure providers to run the application:',
    ],
    items: [
      {
        label: 'Amazon Web Services (ap-south-1)',
        text: 'Amazon Cognito for authentication and Hosted UI / Managed Login, API Gateway and AWS Lambda for backend APIs, Amazon DynamoDB for shop, menu, and audit data, and private Amazon S3 buckets served via Amazon CloudFront for uploaded images.',
      },
      {
        label: 'Vercel',
        text: 'Hosts and serves the Next.js web application and edge routes.',
      },
      {
        label: 'Google OAuth (optional)',
        text: 'Used only when you choose "Continue with Google" to authenticate your merchant account.',
      },
    ],
  },
  {
    id: 'choices-retention',
    number: '06',
    title: 'Security, Retention & Your Choices',
    items: [
      {
        label: 'Security safeguards',
        text: 'All traffic is served over HTTPS, OAuth logins use Authorization Code flow with PKCE, API requests verify scoped Cognito access tokens and shop ownership, and uploaded media is stored in a private S3 bucket accessed only through CloudFront Origin Access Control.',
      },
      {
        label: 'Managing or removing your data',
        text: 'Merchants can update shop details, hide or delete menu groups and items, and replace logos or item photos at any time from the Merchant Studio (except while a shop is suspended). Visitors can clear saved menu estimates by clearing the cart or browser localStorage, and signed-in users can sign out at any time to clear session cookies.',
      },
      {
        label: 'Policy updates & inquiries',
        text: 'We may update this Privacy Policy as Open Menu evolves, reflecting the latest revision date at the top of this page. For questions about your account, shop data, or deletion requests, please contact the Open Menu platform administrator.',
      },
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className='flex min-h-screen flex-col bg-background text-foreground'>
      <AppHeader>
        <BrandLockup />
      </AppHeader>

      <main className='flex-1'>
        <section className='mx-auto max-w-4xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16'>
          <p className='inline-flex items-center rounded-full border border-[#dfd2c0] bg-paper/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest'>
            Last updated · {LAST_UPDATED}
          </p>
          <h1 className='mt-5 font-bricolage text-4xl font-bold leading-[1.02] tracking-[-0.06em] text-forest sm:text-6xl'>
            Privacy Policy
          </h1>
          <p className='mt-5 max-w-2xl text-base leading-7 text-[#626258] sm:text-lg sm:leading-8'>
            How Open Menu handles merchant accounts, published shop menus,
            authentication cookies, and visitor order estimates.
          </p>
        </section>

        <section className='mx-auto max-w-4xl space-y-6 px-5 pb-16 sm:px-8 sm:pb-24'>
          {sections.map((section) => (
            <article
              key={section.id}
              id={section.id}
              className='rounded-3xl border border-[#e6ddd0] bg-paper p-6 shadow-xs sm:p-8'
            >
              <div className='flex items-baseline gap-3'>
                <span className='font-bricolage text-sm font-bold tracking-[0.14em] text-primary'>
                  {section.number}
                </span>
                <h2 className='font-bricolage text-2xl font-bold tracking-[-0.04em] text-forest'>
                  {section.title}
                </h2>
              </div>

              {section.body && (
                <div className='mt-4 space-y-3 text-sm leading-7 text-[#55564d] sm:text-base'>
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              )}

              {section.items && (
                <ul className='mt-4 space-y-4 text-sm leading-7 text-[#55564d] sm:text-base'>
                  {section.items.map((item) => (
                    <li
                      key={item.label}
                      className='rounded-2xl border border-[#efe6d8] bg-background/60 px-4 py-3.5'
                    >
                      <span className='font-semibold text-foreground'>
                        {item.label}:{' '}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}

          <div className='flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#e6ddd0] bg-[#f0e9dd] px-6 py-5 text-sm text-[#55564d]'>
            <p>Want to see how a published menu looks for your guests?</p>
            <div className='flex flex-wrap gap-3'>
              <Link
                href='/demo-menu'
                className='rounded-full border border-[#d9d0c3] bg-paper px-4 py-2 font-semibold text-foreground transition-colors hover:bg-white'
              >
                Explore the demo
              </Link>
              <Link
                href='/'
                className='rounded-full bg-forest px-4 py-2 font-semibold text-paper transition-colors hover:bg-[#19382e]'
              >
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
