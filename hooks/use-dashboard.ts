'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { getAssistantStatus } from '@/lib/api/assistant-api'
import {
  createAddress,
  deleteAddress,
  getBookingOptions,
  getFreightQuote,
  listAddresses,
  listDocuments,
  listFreightQuotes,
  payFreightQuote,
  requestFreightQuote,
  respondToFreightQuote,
  updateAddress,
  type FreightQuoteRequest,
  type SavedAddressInput,
} from '@/lib/api/dashboard-api'

export const dashboardKeys = {
  addresses: ['addresses'] as const,
  freightQuotes: ['freight-quotes'] as const,
  freightQuote: (id: string) => ['freight-quotes', id] as const,
  documents: ['documents'] as const,
  bookingOptions: ['booking-options'] as const,
}

export function useAddresses() {
  const { isAuthenticated } = useAuth()
  return useQuery({ queryKey: dashboardKeys.addresses, queryFn: listAddresses, enabled: isAuthenticated })
}

export function useSaveAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id?: string; payload: Partial<SavedAddressInput> }) =>
      id ? updateAddress(id, payload) : createAddress(payload as SavedAddressInput),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.addresses }),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAddress(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.addresses }),
  })
}

export function useFreightQuotes(status?: string) {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: [...dashboardKeys.freightQuotes, status ?? 'all'],
    queryFn: () => listFreightQuotes({ status, limit: 50 }),
    enabled: isAuthenticated,
  })
}

export function useFreightQuote(id: string) {
  const { isAuthenticated } = useAuth()
  return useQuery({ queryKey: dashboardKeys.freightQuote(id), queryFn: () => getFreightQuote(id), enabled: isAuthenticated && !!id, retry: false })
}

export function useRequestFreightQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: FreightQuoteRequest) => requestFreightQuote(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.freightQuotes }),
  })
}

export function useRespondToFreightQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'decline' | 'cancel' }) => respondToFreightQuote(id, action),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.freightQuotes }),
  })
}

export function usePayFreightQuote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => payFreightQuote(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: dashboardKeys.freightQuotes })
      qc.invalidateQueries({ queryKey: ['wallet'] })
      qc.invalidateQueries({ queryKey: dashboardKeys.documents })
    },
  })
}

export function useDocuments() {
  const { isAuthenticated } = useAuth()
  return useQuery({ queryKey: dashboardKeys.documents, queryFn: listDocuments, enabled: isAuthenticated })
}

export function useBookingOptions() {
  return useQuery({ queryKey: dashboardKeys.bookingOptions, queryFn: getBookingOptions, staleTime: 5 * 60 * 1000 })
}

// ---------- AI assistant ----------

/** Whether the AI assistant is switched on (the server has its key). */
export function useAssistantStatus() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['assistant-status'],
    queryFn: getAssistantStatus,
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: false,
  })
}
