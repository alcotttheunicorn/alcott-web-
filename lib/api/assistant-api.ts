import apiClient from '@/lib/api-client'

export interface AssistantMessage {
  role: 'user' | 'assistant'
  content: string
}

export async function getAssistantStatus() {
  const { data } = await apiClient.get('/assistant/status')
  return data.data as { available: boolean }
}

export async function sendAssistantMessage(messages: AssistantMessage[]) {
  const { data } = await apiClient.post('/assistant/chat', { messages }, { timeout: 45000 })
  return data.data as { reply: string; handed_over_ticket_id: string | null }
}
