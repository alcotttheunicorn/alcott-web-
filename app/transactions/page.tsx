'use client'

import { useEffect } from 'react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useTransactionsInfinite } from '@/hooks/use-wallet'
import { formatDateTime } from '@/lib/utils'
import { formatCurrency } from '@/lib/currency'

export default function TransactionHistoryPage() {

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetching: loading,
  } = useTransactionsInfinite(20)

  const transactions = data?.pages.flatMap((page) => page.data?.transactions ?? []) ?? []
  const hasMore = !!hasNextPage

  const loadMore = () => {
    if (loading || !hasMore) return
    fetchNextPage()
  }

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop !== document.documentElement.offsetHeight || loading) {
        return
      }
      loadMore()
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, hasMore])

  const getTransactionColor = (type: string) => {
    switch ((type ?? '').toUpperCase()) {
      case 'ORDER':
        return 'bg-blue-100 text-blue-600'
      case 'TOPUP':
      case 'FUNDING':
        return 'bg-green-100 text-green-600'
      case 'PAYMENT':
      case 'SHIPMENT_PAYMENT':
        return 'bg-purple-100 text-purple-600'
      case 'WALLET':
      case 'WITHDRAWAL':
        return 'bg-orange-100 text-orange-600'
      case 'REFUND':
        return 'bg-emerald-100 text-emerald-600'
      default:
        return 'bg-gray-100 text-gray-600'
    }
  }

  const isCredit = (type?: string) => {
    const t = (type ?? '').toUpperCase()
    return t === 'FUNDING' || t === 'REFUND' || t === 'TOPUP'
  }

  const typeLabel = (type?: string) => {
    switch ((type ?? '').toUpperCase()) {
      case 'FUNDING':
        return 'Wallet Top-up'
      case 'SHIPMENT_PAYMENT':
        return 'Shipment Payment'
      case 'REFUND':
        return 'Refund'
      case 'WITHDRAWAL':
        return 'Withdrawal'
      default:
        return undefined
    }
  }

  return (
    <UserAppLayout activeNav="wallet" headerTitle={{ title: "Transaction History" }}>
      <div className="mx-auto w-full max-w-8xl px-4 py-4 lg:px-6 lg:py-6">
        {/* Transaction List */}
        <div className="space-y-0">
          {transactions.map((transaction, index) => {
            const txType = (transaction.type ?? '').toUpperCase()
            const credit = isCredit(transaction.type)
            const amount =
              typeof transaction.amount === 'number'
                ? transaction.amount
                : Number(transaction.amount) || 0
            return (
            <div key={transaction.id ?? index} className="bg-white border-b border-gray-100 p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getTransactionColor(transaction.type ?? '')} shrink-0`}>
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    {txType === 'ORDER' && (
                      <path d="M19 7h-3V6a4 4 0 0 0-8 0v1H5a1 1 0 0 0-1 1v11a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V8a1 1 0 0 0-1-1zM10 6a2 2 0 0 1 4 0v1h-4V6zm8 13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9h2v1a1 1 0 0 0 2 0V9h4v1a1 1 0 0 0 2 0V9h2v10z"/>
                    )}
                    {(txType === 'TOPUP' || txType === 'FUNDING') && (
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                    )}
                    {(txType === 'PAYMENT' || txType === 'SHIPMENT_PAYMENT') && (
                      <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/>
                    )}
                    {(txType === 'WALLET' || txType === 'WITHDRAWAL') && (
                      <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
                    )}
                    {txType === 'REFUND' && (
                      <path d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>
                    )}
                    {!txType && (
                      <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
                    )}
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-gray-900 mb-1">
                    {transaction.title ?? typeLabel(transaction.type) ?? 'Transaction'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {transaction.description ?? ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                {amount > 0 && (
                  <span className={`text-sm font-bold ${credit ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {credit ? '+' : '\u2212'}{formatCurrency(amount, transaction.currency === 'USD' ? 'USD' : 'NGN')}
                  </span>
                )}
                <span className="text-xs text-gray-400">
                  {formatDateTime(transaction.created_at)}
                </span>
              </div>
            </div>
            )
          })}

          {/* Loading indicator */}
          {loading && (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4043FF]"></div>
            </div>
          )}

          {/* End of list indicator */}
          {!hasMore && transactions.length > 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500">
                You've reached the end of your transaction history
              </p>
            </div>
          )}
        </div>
      </div>
    </UserAppLayout>
  )
}