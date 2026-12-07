import { useEffect } from 'react'

export interface PageMeta {
  title: string
  description: string
  image?: string
  type?: 'website' | 'article'
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

/**
 * Keeps the document title and share metadata in sync with the current route.
 * No extra dependency; the tags live in index.html and are updated in place.
 */
export function usePageMeta({ title, description, image, type = 'website' }: PageMeta) {
  useEffect(() => {
    document.title = title
    upsertMeta('meta[name="description"]', 'name', 'description', description)
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title)
    upsertMeta(
      'meta[property="og:description"]',
      'property',
      'og:description',
      description,
    )
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', type)
    if (image) {
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', image)
    }
  }, [title, description, image, type])
}
