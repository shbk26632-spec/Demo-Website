import Arrow from '../Arrow.jsx'

export default function ContactSection() {
  return (
    <section className="qa-cta" id="contact">
      <div><p className="qa-eyebrow">READY TO MAKE RELEASES CALMER?</p><h2>Let’s make quality<br /><em>part of the process.</em></h2></div>
      <a className="qa-button qa-button-light" href="mailto:hello@example.com">Talk to Testwright <Arrow diagonal /></a>
      <span className="qa-cta-mark">TW.</span>
    </section>
  )
}
