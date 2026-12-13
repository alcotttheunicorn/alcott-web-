'use client'

import { LegalDocumentPage } from '@/components/public/LegalDocumentPage'
import { getPolicies } from '@/lib/api/policies-api'

export default function PoliciesPage() {
  return <LegalDocumentPage kind="privacy" fallbackTitle="Privacy policy" load={getPolicies} />
}
