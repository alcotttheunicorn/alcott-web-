'use client'

import { useState } from 'react'

interface FinanceCardProps {
    amountPaid: number
    paymentMethod: string
    paymentStatus: string
    cost: number
    profit: number
    currency: string
    editable?: boolean
    disabled?: boolean
    onSave?: (values: { amountPaid: number; paymentMethod: string; paymentStatus: string; cost: number }) => void
}

function formatCurrency(amount: number, currency: string) {
    return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function FinanceCard({
    amountPaid,
    paymentMethod,
    paymentStatus,
    cost,
    profit,
    currency,
    editable,
    disabled,
    onSave,
}: FinanceCardProps) {
    const [editing, setEditing] = useState(false)
    const [amount, setAmount] = useState(amountPaid > 0 ? String(amountPaid) : '')
    const [method, setMethod] = useState(paymentMethod)
    const [status, setStatus] = useState(paymentStatus)
    const [expenseAmount, setExpenseAmount] = useState(String(Math.abs(cost)))

    const startEdit = () => {
        setAmount(amountPaid > 0 ? String(amountPaid) : '')
        setMethod(paymentMethod)
        setStatus(paymentStatus)
        setExpenseAmount(String(Math.abs(cost)))
        setEditing(true)
    }

    const cancelEdit = () => setEditing(false)

    const submit = () => {
        const parsed = Number(amount)
        const parsedExpenses = Number(expenseAmount)
        if (!Number.isFinite(parsed) || parsed < 0 || !Number.isFinite(parsedExpenses) || parsedExpenses < 0) return
        onSave?.({ amountPaid: parsed, paymentMethod: method.trim(), paymentStatus: status.trim(), cost: parsedExpenses })
        setEditing(false)
    }

    return (
        <div className="bg-white rounded-lg border border-[#E6E8EE] p-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-[#14202E]">Finance</h3>
                {editable && !editing && (
                    <button onClick={startEdit} disabled={disabled} className="text-[#4043FF] text-xs font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                        EDIT
                    </button>
                )}
                {editing && (
                    <div className="flex items-center gap-2">
                        <button onClick={cancelEdit} disabled={disabled} className="text-xs font-semibold text-[#5B6675] disabled:opacity-50 cursor-pointer">CANCEL</button>
                        <button onClick={submit} disabled={disabled} className="text-xs font-semibold text-[#4043FF] disabled:opacity-50 cursor-pointer">DONE</button>
                    </div>
                )}
            </div>
            {!editing ? (
                <div className="space-y-3">
                    <div className="flex justify-between">
                        <span className="text-sm text-[#5B6675]">Amount paid (Revenue)</span>
                        <span className="text-sm font-semibold text-[#14202E]">
                            {amountPaid > 0 ? formatCurrency(amountPaid, currency) : 'N/A'}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-sm text-[#5B6675]">Payment method</span>
                        <span className="text-sm font-semibold text-[#14202E]">{paymentMethod || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-sm text-[#5B6675]">Payment Status</span>
                        <span className={`text-sm font-semibold ${paymentStatus === 'PAID' ? 'text-green-600' : paymentStatus === 'CANCELLED' ? 'text-red-600' : 'text-[#14202E]'}`}>
                            {paymentStatus}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-sm text-[#5B6675]">Expenses</span>
                        <span className="text-sm font-semibold text-red-500">
                            {cost !== 0 ? formatCurrency(Math.abs(cost), currency) : formatCurrency(0, currency)}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-sm text-[#5B6675]">Profit</span>
                        <span className={`text-sm font-semibold ${profit < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatCurrency(profit, currency)}
                        </span>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs text-[#5B6675] mb-1">Amount paid (Revenue)</label>
                        <input
                            type="number"
                            min={0}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            disabled={disabled}
                            className="w-full h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent disabled:opacity-50"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-[#5B6675] mb-1">Expenses</label>
                        <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={expenseAmount}
                            onChange={(e) => setExpenseAmount(e.target.value)}
                            disabled={disabled}
                            className="w-full h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent disabled:opacity-50"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-[#5B6675] mb-1">Payment method</label>
                        <input
                            type="text"
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                            disabled={disabled}
                            className="w-full h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent disabled:opacity-50"
                        />
                    </div>
                    <div>
                        <label className="block text-xs text-[#5B6675] mb-1">Payment Status</label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            disabled={disabled}
                            className="w-full h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-[#14202E] focus:outline-none focus:ring-2 focus:ring-[#4043FF] focus:border-transparent disabled:opacity-50"
                        >
                            <option value="UNPAID">UNPAID</option>
                            <option value="PAID">PAID</option>
                            <option value="CANCELLED">CANCELLED</option>
                        </select>
                    </div>
                </div>
            )}
        </div>
    )
}