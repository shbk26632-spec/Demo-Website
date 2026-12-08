export default function ProjectEditor({ project, isExisting, busy, onChange, onCancel, onSubmit, onImageChange, onVideoChange, imageFile, videoFile }) {
  return (
    <form className="project-form" onSubmit={onSubmit}>
      <div className="form-heading">
        <h2>{isExisting ? 'Edit project' : 'New project'}</h2>
        <button type="button" className="text-button" onClick={onCancel}>Close</button>
      </div>

      <label>Project name
        <input required value={project.title} onChange={(event) => onChange('title', event.target.value)} placeholder="e.g. Checkout automation suite" />
      </label>
      <div className="form-row">
        <label>Category and year
          <input value={project.type} onChange={(event) => onChange('type', event.target.value)} placeholder="QA AUTOMATION · PLAYWRIGHT" />
        </label>
        <label>Project link
          <input type="url" value={project.link || ''} onChange={(event) => onChange('link', event.target.value)} placeholder="https://example.com" />
        </label>
      </div>
      <label>Description
        <textarea required rows="3" value={project.description} onChange={(event) => onChange('description', event.target.value)} placeholder="Describe the testing challenge and solution." />
      </label>
      <div className="form-row">
        <label>Cover image
          <input type="file" accept="image/*" onChange={(event) => onImageChange(event.target.files?.[0] || null)} />
          {project.image && !imageFile && <small>Current image is saved · choose a new one to replace it</small>}
          {imageFile && <small>{imageFile.name}</small>}
        </label>
        <label>Project video (optional)
          <input type="file" accept="video/*" onChange={(event) => onVideoChange(event.target.files?.[0] || null)} />
          {project.video && !videoFile && <small>Current video is saved · choose a new one to replace it</small>}
          {videoFile && <small>{videoFile.name}</small>}
        </label>
      </div>
      <div className="form-actions">
        <button type="button" className="text-button" onClick={onCancel}>Cancel</button>
        <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save project'}</button>
      </div>
    </form>
  )
}
