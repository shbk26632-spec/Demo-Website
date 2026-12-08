export default function ProjectList({ projects, onEdit, onDelete, onAdd }) {
  if (projects.length === 0) {
    return <div className="admin-empty"><p>No projects yet.</p><button className="text-button" onClick={onAdd}>Add your first project</button></div>
  }

  return (
    <div className="admin-projects">
      {projects.map((project) => (
        <article className="admin-project" key={project.id}>
          <div className="admin-thumb"><div className="project-art">
            {project.image ? <img src={project.image} alt="" /> : <span className="project-mark">{project.mark || project.title?.[0]}</span>}
            <span className="project-stamp">{project.type || 'PROJECT'}</span>
          </div></div>
          <div className="admin-project-copy"><p className="eyebrow">{project.type || 'PROJECT'}</p><h2>{project.title}</h2><p>{project.description}</p></div>
          <div className="admin-actions"><button className="text-button" onClick={() => onEdit(project)}>Edit</button><button className="text-button delete-button" onClick={() => onDelete(project)}>Delete</button></div>
        </article>
      ))}
    </div>
  )
}
