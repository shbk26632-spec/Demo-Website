import { services } from '../../data/homepage.js'
import Reveal from '../Reveal.jsx'

const serviceSymbols = ['↗', '⌘', '▦', '⚡']

export default function ServicesSection() {
  return (
    <section className="qa-section qa-services" id="services">
      <div className="qa-section-heading">
        <div><p className="qa-eyebrow">WHAT WE DO</p><h2>Quality without<br /><em>the bottleneck.</em></h2></div>
        <p>Practical automation focused on the risks that matter, built for your product and your team.</p>
      </div>
      <div className="qa-service-grid">
        {services.map((service, index) => (
          <Reveal key={service.number} delay={index * 80}>
            <article className="qa-service-card">
              <span className="qa-card-number">{service.number}</span>
              <span className="qa-card-symbol" aria-hidden="true">{serviceSymbols[index]}</span>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
              <span className="qa-service-tools">{service.tools}</span>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
