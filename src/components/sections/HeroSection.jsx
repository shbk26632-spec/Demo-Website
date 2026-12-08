import qaImage from '../../Qa.jpg'
import Arrow from '../Arrow.jsx'

export default function HeroSection() {
  return (
    <section className="qa-hero" id="top">
      <div className="qa-hero-copy">
        <p className="qa-eyebrow"><span className="qa-live-dot" /> SOFTWARE QUALITY &amp; TEST AUTOMATION</p>
        <h1>Ship with confidence.<br /><em>Every release.</em></h1>
        <p className="qa-lede">Testwright helps teams catch regressions early with thoughtful QA strategy and dependable browser and API automation.</p>
        <div className="qa-hero-actions">
          <a className="qa-button" href="#contact">Talk about your project <Arrow diagonal /></a>
          <a className="qa-text-link" href="#services">Explore services <Arrow /></a>
        </div>
        <div className="qa-hero-proof"><span>PLAYWRIGHT</span><span>CYPRESS</span><span>API TESTING</span></div>
      </div>
      <div className="qa-hero-visual">
        <img src={qaImage} alt="QA letters in bright green on a coral background" />
        <span className="qa-visual-index">TW / QA 01</span>
        <div className="qa-hero-console" aria-label="Illustrative sample test pipeline">
          <div className="qa-console-header"><span className="qa-console-lights"><i /><i /><i /></span><span>sample-test-flow.yml</span><b>SAMPLE</b></div>
          <div className="qa-console-row"><span>01</span><code>browser / checkout</code><strong>PASS</strong></div>
          <div className="qa-console-row"><span>02</span><code>api / order status</code><strong>PASS</strong></div>
          <div className="qa-console-footer"><span>CHROMIUM</span><span>API</span><span>CI READY</span></div>
        </div>
        <span className="qa-visual-caption">A SAMPLE AUTOMATION FLOW</span>
      </div>
    </section>
  )
}
