import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container } from '@/components/marketing/MarketingBlocks'
import { EMAIL } from '@/lib/site/content'
import { DeleteAccountForm } from './DeleteAccountForm'

export default function DeleteAccountPage() {
  return (
    <PublicPageShell kicker="Your account" title="Delete your Alcott account">
      <section className="py-14 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl space-y-8 text-[#3A4654] leading-relaxed">
            <div>
              <h2 className="text-xl font-bold text-[#14202E]">How to delete it</h2>
              <ol className="mt-3 list-decimal space-y-1 pl-5">
                <li>In the Alcott app, open <strong>Profile</strong> and tap <strong>Delete my account</strong>.</li>
                <li>Or sign in on this website and use the button below.</li>
                <li>Can&apos;t sign in? Email <a className="font-semibold text-[#4043FF]" href={`mailto:${EMAIL}?subject=Delete%20my%20account`}>{EMAIL}</a> from the email address on your account and we&apos;ll delete it within 7 days.</li>
              </ol>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#14202E]">What we delete</h2>
              <p className="mt-3">Your name, phone number, date of birth, address, profile photo, saved addresses, unfinished bookings, cart, notifications and uploaded documents that aren&apos;t attached to a shipment. You won&apos;t be able to sign in again, and your email address is freed so you can open a new account later.</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#14202E]">What we keep</h2>
              <p className="mt-3">Records of shipments you sent and payments you made, including the sender and receiver details on them. The law requires us to keep these for accounting, tax and customs, for up to 6 years. They are no longer linked to a profile you can sign in to.</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#14202E]">Before you delete</h2>
              <p className="mt-3">Shipments still in progress must be delivered or cancelled first, and any money in your wallet must be spent or refunded. Email us for a refund.</p>
            </div>
            <DeleteAccountForm />
          </div>
        </Container>
      </section>
    </PublicPageShell>
  )
}
