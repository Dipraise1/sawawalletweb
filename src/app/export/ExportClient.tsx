'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PrivyProvider, useLogin, useLogout, usePrivy, useExportWallet } from '@privy-io/react-auth'
import { useExportWallet as useExportSolanaWallet } from '@privy-io/react-auth/solana'

// Same Privy app as the mobile app, so signing in here with the same email,
// phone, Apple ID or passkey reaches the same user and the same wallets.
// The app ID is public (it ships in the app bundle too); the secret never
// comes near this page.
const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || 'cmfl23j8200erl50b5m043a1p'

type EmbeddedWallet = { address: string; chainType: 'ethereum' | 'solana' }

const CHAIN_LABEL: Record<EmbeddedWallet['chainType'], { name: string; covers: string; importInto: string }> = {
  ethereum: {
    name: 'EVM wallet',
    covers: 'Ethereum, Base, Arbitrum, Polygon, BNB Chain, HyperEVM, Robinhood Chain and the other EVM networks in Sawa',
    importInto: 'MetaMask, Rabby, Coinbase Wallet',
  },
  solana: {
    name: 'Solana wallet',
    covers: 'SOL, USDC and USDT on Solana, and your Solana tokens',
    importInto: 'Phantom, Solflare, Backpack',
  },
}

function short(addr: string) {
  return addr.length > 14 ? `${addr.slice(0, 6)}…${addr.slice(-6)}` : addr
}

function ExportFlow() {
  const { ready, authenticated, user } = usePrivy()
  const { login } = useLogin()
  const { logout } = useLogout()
  const { exportWallet: exportEvm } = useExportWallet()
  const { exportWallet: exportSolana } = useExportSolanaWallet()
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const wallets: EmbeddedWallet[] = (user?.linkedAccounts ?? [])
    .filter((a: any) => a.type === 'wallet' && a.walletClientType === 'privy' && (a.chainType === 'ethereum' || a.chainType === 'solana'))
    .map((a: any) => ({ address: a.address as string, chainType: a.chainType as EmbeddedWallet['chainType'] }))
    // Ethereum first, then Solana; de-duplicate defensively.
    .filter((w, i, arr) => arr.findIndex((x) => x.address === w.address) === i)
    .sort((a, b) => a.chainType.localeCompare(b.chainType))

  const reveal = async (w: EmbeddedWallet) => {
    setError(null)
    setBusy(w.address)
    try {
      if (w.chainType === 'ethereum') await exportEvm({ address: w.address })
      else await exportSolana({ address: w.address })
    } catch (e: any) {
      const msg = String(e?.message || e || '')
      // Closing the modal is not an error worth showing.
      if (!/closed|cancel/i.test(msg)) setError('Could not open the export window. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="min-h-[70vh] pt-28 sm:pt-32 pb-20 px-4">
      <div className="max-w-xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl text-charcoal mb-3">Export your wallet</h1>
        <p className="text-gray-600 mb-8 leading-relaxed">
          Your Sawa wallet is yours. Sign in with the same login you use in the app to reveal its private key and
          import it into any other wallet. Your key is shown inside a secure Privy window on a separate domain —
          Sawa never sees it.
        </p>

        {!ready ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : !authenticated ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-semibold text-charcoal mb-2">Sign in</h2>
            <p className="text-sm text-gray-600 mb-6">
              Use the exact method you use in the Sawa app — the same email, phone number, Apple ID or passkey.
              A different login would be a different account.
            </p>
            <button
              onClick={() => login()}
              className="w-full rounded-xl bg-forest-green text-white font-medium py-3 hover:bg-forest-green-dark transition-colors"
            >
              Sign in
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-6">
              <h2 className="font-semibold text-amber-900 mb-2">Before you continue</h2>
              <ul className="text-sm text-amber-900/90 space-y-1.5 list-disc pl-5">
                <li>Anyone who has your private key can take everything in the wallet. Sawa cannot reverse it.</li>
                <li>Never share it, never paste it into a website, and never send it to anyone — including Sawa support. We will never ask for it.</li>
                <li>Do this somewhere private. Don&apos;t screenshot it or save it in notes, email or cloud storage.</li>
              </ul>
              <label className="mt-4 flex items-start gap-3 text-sm text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-forest-green"
                />
                <span>I understand that whoever has this key controls my funds.</span>
              </label>
            </div>

            {wallets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
                No Sawa wallet is linked to this login. Make sure you signed in with the same method you use in the
                app — then sign out below and try again.
              </div>
            ) : (
              <div className="space-y-3">
                {wallets.map((w) => {
                  const meta = CHAIN_LABEL[w.chainType]
                  return (
                    <div key={w.address} className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-charcoal">{meta.name}</p>
                          <p className="font-mono text-xs text-gray-500 mt-1 break-all" title={w.address}>
                            {short(w.address)}
                          </p>
                        </div>
                        <button
                          onClick={() => reveal(w)}
                          disabled={!acknowledged || busy !== null}
                          className="shrink-0 rounded-xl bg-forest-green text-white text-sm font-medium px-4 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-forest-green-dark transition-colors"
                        >
                          {busy === w.address ? 'Opening…' : 'Reveal key'}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                        Covers {meta.covers}. Import into {meta.importInto}.
                      </p>
                    </div>
                  )
                })}
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="text-xs text-gray-500 leading-relaxed space-y-2">
              <p>
                Bitcoin and Sui aren&apos;t covered here. Your Bitcoin wallet is restored with the recovery phrase
                you wrote down when you set it up in the app.
              </p>
              <p>
                Exporting does not remove the wallet from Sawa — you can keep using the app as before.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-gray-500 truncate">
                Signed in{user?.email?.address ? ` as ${user.email.address}` : user?.phone?.number ? ` as ${user.phone.number}` : ''}
              </p>
              <button onClick={() => logout()} className="text-sm text-forest-green font-medium hover:underline">
                Sign out
              </button>
            </div>
          </div>
        )}

        <p className="mt-10 text-xs text-gray-500">
          Questions? <Link href="/contact" className="text-forest-green hover:underline">Contact support</Link> — and
          remember, we will never ask for your key.
        </p>
      </div>
    </main>
  )
}

export default function ExportClient() {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ['email', 'sms', 'apple', 'passkey'],
        appearance: {
          theme: 'light',
          accentColor: '#2D5016',
          logo: 'https://sawawallet.org/logo.png',
          landingHeader: 'Sign in to Sawa',
          loginMessage: 'Use the same login as in the Sawa app.',
        },
        // Never create wallets from this page: it exists only to export the
        // ones the app already made. A fresh wallet here would be an empty
        // stranger to the user's real balance.
        embeddedWallets: {
          ethereum: { createOnLogin: 'off' },
          solana: { createOnLogin: 'off' },
        },
      }}
    >
      <ExportFlow />
    </PrivyProvider>
  )
}
