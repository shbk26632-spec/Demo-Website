import Arrow from '../Arrow.jsx'

export default function SiteHeader() {
  return (
    <nav className="qa-nav" aria-label="Main navigation">
      <a className="qa-logo qa-full-name" href="#top" aria-label="Testwright home">Testwright<span>.</span></a>
      <div className="qa-nav-links">
        <a href="#services">Services</a>
        <a href="#frameworks">Frameworks</a>
        <a href="#approach">Approach</a>
        <a href="#work">Work</a>
        <a className="qa-nav-cta" href="#contact">Let’s talk <Arrow diagonal /></a>
      </div>
    </nav>
  )
}
