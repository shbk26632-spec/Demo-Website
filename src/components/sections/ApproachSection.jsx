import Arrow from '../Arrow.jsx'

const steps = [
  { number: '01', title: 'Understand the risk', text: 'Map key user journeys, current pain points, and the release checks you need.' },
  { number: '02', title: 'Build the right coverage', text: 'Create readable Playwright or Cypress tests with stable fixtures and useful assertions.' },
  { number: '03', title: 'Make it part of delivery', text: 'Run the right checks in CI and give the team clear results they can act on.' },
]

export default function ApproachSection() {
  return (
    <section className="qa-approach" id="approach">
      <div className="qa-section qa-approach-inner">
        <div className="qa-approach-intro">
          <p className="qa-eyebrow">A CLEAR, COLLABORATIVE PROCESS</p>
          <h2>From flaky checks<br />to <em>trusted signals.</em></h2>
          <p>Automation should help your team move with confidence. We build a maintainable system around how you ship.</p>
          <a className="qa-text-link" href="#contact">Let’s find your next step <Arrow diagonal /></a>
        </div>
        <div className="qa-steps">
          {steps.map((step) => (
            <article key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></article>
          ))}
        </div>
      </div>
    </section>
  )
}
