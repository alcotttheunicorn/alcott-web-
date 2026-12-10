import { TestimonialCard } from './testimonial-card'

const testimonials = [
  {
    name: "Sola Osinioki",
    title: "Senior Business Executive",
    company: "Microsoft",
    quote: "Alcott is very efficient, sent a package from London, UK to a suburb in Makurdi, Nigeria. the process was smooth and the recipient got the package in good condition",
  },
  {
    name: "Eddie Osarenkhoe",
    title: "M.D ",
    company: "Serock Energy Services Limited.",
    quote: "Alcott exceeded our expectations. They seamlessly picked up our oil and gas drilling equipment from aberdeen, handled all customs procedures, and delivered it to Lagos - all within just 5 days. Their efficiency and professionalism have truly set a new standard in logistics.",
  },
  {
    name: "Joseph Ojike",
    title: "C.E.O ",
    company: "Forwarding Orthopaedics",
    quote: "Our shipment of medical implants from Italy and France are always delivered on time, typically within 7 days. Alcott's reliable serviceand attention to detailgive us the confidence to focuson our core mission of delivering quality healthcare.",
  }
]

export function TestimonialsSection() {
  return (
    <section className="bg-[#F5F6FA] py-16 sm:py-24">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
        <div className="text-center">
          <h2 className="mx-auto max-w-4xl text-3xl font-extrabold leading-tight tracking-tight text-[#14202E] sm:text-4xl">
            Don&apos;t just take our word for it. <span className="text-[#4043FF]">See for yourself.</span>
          </h2>
        </div>

        <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <TestimonialCard
              key={index}
              name={testimonial.name}
              title={testimonial.title}
              company={testimonial.company}
              quote={testimonial.quote}
              featured={index === 1}
            />
          ))}
        </div>

      </div>
    </section>
  )
}
