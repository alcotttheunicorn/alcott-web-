'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from './use-auth'
import { deleteShipmentDraft, getShipmentDraft, listShipmentDrafts } from '@/lib/api/shipment-drafts-api'

export const shipmentDraftKeys = {
  all: ['shipment-drafts'] as const,
  detail: (id: string) => ['shipment-drafts', id] as const,
}

export function useShipmentDrafts() {
  const { isAuthenticated } = useAuth()
  return useQuery({ queryKey: shipmentDraftKeys.all, queryFn: listShipmentDrafts, enabled: isAuthenticated })
}

export function useShipmentDraft(id: string | null) {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: shipmentDraftKeys.detail(id || ''),
    queryFn: () => getShipmentDraft(id as string),
    enabled: isAuthenticated && !!id,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

export function useDiscardShipmentDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteShipmentDraft,
    onSuccess: () => qc.invalidateQueries({ queryKey: shipmentDraftKeys.all }),
  })
}
