'use client'

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion'
import Image from 'next/image'
import { JsonLd, faqLd } from '@/components/seo/JsonLd'

const FAQ_ITEMS = [
    {
        question: 'How do I get a quote for shipping?',
        answer: 'Use the rate calculator at the top of this page for parcels. For larger cargo, send us the origin, destination, weight, dimensions and what is inside, and we will quote you.',
    },
    {
        question: 'How long does shipping take?',
        answer: 'It depends on the origin and whether it goes by air or sea. We give you an estimated time with every quote.',
    },
    {
        question: 'Where can I ship foodstuff to?',
        answer: 'Tell us the destination country and the items. Rules differ by country, and we will confirm what can go before you ship.',
    },
    {
        question: 'What food items can I not ship?',
        answer: 'Each destination has its own restricted list. Send us the list of items and we will check it for you.',
    },
    {
        question: 'What does cargo shipping cost?',
        answer: 'Cost depends on weight, size, route and mode. Get an instant rate for parcels above, or request a quote for larger cargo.',
    },
    {
        question: 'How much is customs duty?',
        answer: 'Duty depends on the item\'s HS code and value. We estimate duty and charges before you ship, so there are no surprises.',
    },
    {
        question: 'How do I use the web app?',
        answer: 'Register with your email or phone number, then book, pay and track shipments from your dashboard.',
    },
]

export function FAQSection() {
    return (
        <section id="faq" className="bg-white py-16 sm:py-24">
            <JsonLd data={faqLd(FAQ_ITEMS.map((item) => ({ q: item.question, a: item.answer })))} />
            <div className="mx-auto grid max-w-[1200px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-[360px_1fr] lg:gap-16 lg:px-10">
                <div className="relative mx-auto flex min-h-[280px] w-full max-w-sm items-center justify-center sm:min-h-[360px]">
                    <div className="absolute h-48 w-48 rounded-full bg-[#E5332A] sm:h-64 sm:w-64" aria-hidden="true" />
                    <div className="relative w-[160px] rotate-[14deg] overflow-hidden rounded-[1.8rem] border-[7px] sm:w-[210px] sm:rounded-[2.2rem] sm:border-[9px] lg:w-[230px] border-[#14202E] bg-white shadow-2xl">
                        <Image
                            src="/landing-app-tracking.png"
                            alt="Shipment progress displayed in the Alcott app"
                            width={428}
                            height={926}
                            className="h-auto w-full"
                        />
                    </div>
                </div>
                <div>
                    <span className="text-sm font-bold tracking-[0.18em] text-[#E5332A]">FAQ</span>
                    <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-4xl">
                        Got questions? We have answers.
                    </h2>
                    <p className="mb-5 mt-3 text-base text-[#5B6675]">
                        Everything you need to know about our shipping, pricing and platform.
                    </p>

                    <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
                        {FAQ_ITEMS.map((item, index) => (
                            <AccordionItem key={index} value={`item-${index + 1}`} className="border-b border-[#E6E8EE]">
                                <AccordionTrigger className="gap-4 py-5 text-left text-base font-semibold text-[#14202E] hover:text-[#4043FF] hover:no-underline sm:text-lg">
                                    {item.question}
                                </AccordionTrigger>
                                <AccordionContent className="max-w-2xl pb-5 text-sm leading-relaxed text-[#3A4654] sm:text-base">
                                    {item.answer}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </div>
        </section>
    )
}
