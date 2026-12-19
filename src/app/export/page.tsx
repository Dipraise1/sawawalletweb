'use client'

import dynamic from 'next/dynamic'

// Privy's SDK touches window/crypto on import, so the export flow renders on the
// client only.
const ExportClient = dynamic(() => import('./ExportClient'), {
  ssr: false,
  loading: () => (
    <main className="min-h-[70vh] flex items-center justify-center pt-28 pb-16 px-4">
      <p className="text-sm text-gray-500">Loading…</p>
    </main>
  ),
})

export default function ExportPage() {
  return <ExportClient />
}
