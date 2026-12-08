import { testingTools } from '../../data/homepage.js'

export default function ToolBand() {
  return (
    <section className="qa-toolband" aria-label="Testing tools">
      <p>TESTING THAT FITS YOUR STACK</p>
      <div>{testingTools.map((tool) => <span key={tool}>{tool}</span>)}</div>
    </section>
  )
}
