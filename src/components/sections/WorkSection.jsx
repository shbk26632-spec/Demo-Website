import Arrow from '../Arrow.jsx'
import ProjectArtwork from '../ProjectArtwork.jsx'
import Reveal from '../Reveal.jsx'

export default function WorkSection({ projects }) {
  return (
    <section className="qa-section qa-work" id="work">
      <div className="qa-section-heading">
        <div><p className="qa-eyebrow">SELECTED QA WORK</p><h2>Better checks.<br /><em>Better releases.</em></h2></div>
        <p>Examples and case studies from the Testwright team.</p>
      </div>
      {projects.length ? (
        <div className="qa-case-grid">
          {projects.map((project) => (
            <Reveal key={project.id}>
              <a className="qa-case-card" href={project.link || '#contact'} target={project.link ? '_blank' : undefined} rel={project.link ? 'noreferrer' : undefined}>
                <ProjectArtwork project={project} />
                <div className="qa-case-info"><p className="qa-eyebrow">{project.type}</p><h3>{project.title}</h3><p>{project.description}</p><span className="qa-case-arrow"><Arrow diagonal /></span></div>
              </a>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="qa-work-empty">
          <span className="qa-empty-mark">TW<span>.</span></span>
          <div><h3>Case studies are on the way.</h3><p>We’re preparing QA automation examples. Get in touch to talk through your testing goals.</p></div>
          <a className="qa-text-link" href="#contact">Start a conversation <Arrow diagonal /></a>
        </div>
      )}
    </section>
  )
}
