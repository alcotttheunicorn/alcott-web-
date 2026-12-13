export const CLAIM_STATUS: Record<string, { label: string; tone: 'green' | 'blue' | 'orange' | 'red' | 'grey' }> = {
  NEW: { label: 'Received', tone: 'blue' }, INVESTIGATING: { label: 'Being reviewed', tone: 'orange' }, MORE_INFO: { label: 'We need more information', tone: 'red' },
  APPROVED: { label: 'Approved', tone: 'green' }, REJECTED: { label: 'Not approved', tone: 'grey' }, PAID: { label: 'Paid', tone: 'green' }, CLOSED: { label: 'Closed', tone: 'grey' },
}
