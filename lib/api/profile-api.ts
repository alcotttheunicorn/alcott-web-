import apiClient from '@/lib/api-client'
import type { ApiResponse, MessageResponse, ProfileData } from './types'

export async function getProfile(): Promise<ApiResponse<ProfileData>> {
  const { data } = await apiClient.get('/profile')
  return data
}

export async function setupProfile(formData: FormData): Promise<ApiResponse<ProfileData>> {
  const { data } = await apiClient.post('/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function updateProfile(formData: FormData): Promise<ApiResponse<ProfileData>> {
  const { data } = await apiClient.patch('/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function resendPhoneOtp(): Promise<MessageResponse> {
  return Promise.reject(new Error('Phone OTP resend has been removed'))
}
/** Deletes the signed-in customer's account. The API refuses (409) while shipments are in progress or the wallet holds money. */
export async function deleteAccount(): Promise<MessageResponse> {
  const { data } = await apiClient.delete('/profile', { data: { confirm: 'DELETE' } })
  return data
}

export const deleteAccountError = (e: unknown, fallback = 'Your account could not be deleted. Please try again.') =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
