import { useState } from 'react'
import { frameworks } from '../data/homepage.js'
import Arrow from './Arrow.jsx'
import Reveal from './Reveal.jsx'

export default function FrameworksSection() {
  const [activeFilter, setActiveFilter] = useState('All')
  const filters = ['All', 'Web', 'Mobile', 'API']
  const visibleFrameworks = activeFilter === 'All'
    ? frameworks
    : frameworks.filter((framework) => framework.group === activeFilter)

  return (
    <section className="qa-section qa-frameworks" id="frameworks">
      <div className="qa-section-heading">
        <div>
          <p className="qa-eyebrow">TOOLS FOR THE RIGHT TEST LAYER</p>
          <h2>One stack.<br /><em>Different strengths.</em></h2>
        </div>
        <p>We choose a framework to match the product, test layer, and team workflow—not just the latest trend.</p>
      </div>

      <div className="qa-framework-controls" aria-label="Filter frameworks">
        <div className="qa-framework-filters" role="group" aria-label="Framework category">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter}
              className={activeFilter === filter ? 'is-active' : ''}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>
        <span aria-live="polite">{String(visibleFrameworks.length).padStart(2, '0')} TOOLS</span>
      </div>

      <div className="qa-framework-grid">
        {visibleFrameworks.map((framework, index) => (
          <Reveal key={framework.name} delay={index * 70}>
            <article className="qa-framework-card">
              <div className="qa-framework-meta"><span>{framework.number}</span><span>{framework.category}</span></div>
              <h3>{framework.name}</h3>
              <p>{framework.description}</p>
              <a href={framework.link} target="_blank" rel="noreferrer">
                {framework.linkLabel} <Arrow diagonal />
              </a>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
