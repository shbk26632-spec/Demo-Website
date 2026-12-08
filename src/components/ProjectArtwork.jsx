export default function ProjectArtwork({ project }) {
  return (
    <div className="project-art">
      {project.image ? (
        <img src={project.image} alt={`${project.title} project`} />
      ) : (
        <span className="project-mark">{project.mark || project.title?.[0]}</span>
      )}
      {project.video && (
        <video className="project-video-preview" src={project.video} muted loop autoPlay playsInline />
      )}
      {(project.type || project.title) && (
        <span className="project-stamp">{project.type || 'QA PROJECT'}</span>
      )}
    </div>
  )
}
