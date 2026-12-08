import { useEffect, useState } from 'react'
import { isQaProject } from '../data/homepage.js'

export function useQaProjects() {
  const [projects, setProjects] = useState([])

  useEffect(() => {
    let isCurrent = true

    fetch('/api/projects')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (isCurrent && Array.isArray(data)) setProjects(data.filter(isQaProject))
      })
      .catch(() => {})

    return () => { isCurrent = false }
  }, [])

  return projects
}
