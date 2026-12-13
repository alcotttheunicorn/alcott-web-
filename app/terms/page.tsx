'use client'

import { LegalDocumentPage } from '@/components/public/LegalDocumentPage'
import { getTerms } from '@/lib/api/policies-api'

export default function TermsPage() {
  return <LegalDocumentPage kind="terms" fallbackTitle="Terms of use" load={getTerms} />
}
