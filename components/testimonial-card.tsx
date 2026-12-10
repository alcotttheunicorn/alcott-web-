interface TestimonialCardProps {
  name: string
  title: string
  company: string
  quote: string
  featured?: boolean
}

export function TestimonialCard({ name, title, company, quote, featured = false }: TestimonialCardProps) {
  return (
    <figure className={`flex h-full flex-col gap-5 rounded-2xl p-6 sm:p-7 ${featured ? 'bg-[#4043FF] text-white shadow-[0_24px_50px_rgba(61,71,242,.24)] md:-translate-y-3' : 'border border-[#E6E8EE] bg-white text-[#14202E]'}`}>
      <span className={`text-xl tracking-[0.18em] ${featured ? 'text-white' : 'text-[#E5332A]'}`} aria-label="5 stars">★★★★★</span>
      <blockquote className={`flex-1 text-base leading-relaxed ${featured ? 'text-white' : 'text-[#3A4654]'}`}>
        "{quote}"
      </blockquote>
      <figcaption>
        <h4 className="text-base font-bold">{name}</h4>
        <p className={`mt-1 text-sm ${featured ? 'text-[#DDE0FF]' : 'text-[#5B6675]'}`}>
          {title} at {company}
        </p>
      </figcaption>
    </figure>
  )
}
