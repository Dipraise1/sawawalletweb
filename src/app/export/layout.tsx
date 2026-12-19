import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Export your wallet',
  description:
    'Sign in with the same login you use in the Sawa app and reveal the private key of your Sawa wallet, to import it into any standard wallet.',
  alternates: { canonical: 'https://sawawallet.org/export' },
  // A key-export page has no business in search results.
  robots: { index: false, follow: false },
}

export default function ExportLayout({ children }: { children: React.ReactNode }) {
  return children
}
