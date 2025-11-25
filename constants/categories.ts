export interface CategoryMeta {
    slug: string
    name: string
    description: string
    icon: string
}

export const CATEGORY_META: CategoryMeta[] = [
    {
        slug: 'frontend',
        name: 'Frontend',
        description: 'Client-side frameworks, UI kits, and rendering tools',
        icon: 'i-heroicons-computer-desktop'
    },
    {
        slug: 'backend',
        name: 'Backend',
        description: 'APIs, runtimes, and server-side frameworks',
        icon: 'i-heroicons-server'
    },
    {
        slug: 'devops',
        name: 'DevOps',
        description: 'Deployment, CI/CD, containers, and infrastructure',
        icon: 'i-heroicons-cloud'
    },
    {
        slug: 'mobile',
        name: 'Mobile',
        description: 'iOS, Android, and cross-platform mobile tooling',
        icon: 'i-heroicons-device-phone-mobile'
    },
    {
        slug: 'database',
        name: 'Database',
        description: 'SQL, NoSQL, and distributed data engines',
        icon: 'i-heroicons-circle-stack'
    },
    {
        slug: 'security',
        name: 'Security',
        description: 'Security tooling, audits, and best practices',
        icon: 'i-heroicons-shield-check'
    },
    {
        slug: 'ai',
        name: 'AI',
        description: 'Artificial intelligence, ML frameworks, and LLM tooling',
        icon: 'i-heroicons-cpu-chip'
    },
    {
        slug: 'cloud',
        name: 'Cloud',
        description: 'Public cloud services and edge platforms',
        icon: 'i-heroicons-globe-alt'
    },
    {
        slug: 'framework',
        name: 'Framework',
        description: 'Full-stack frameworks and scaffolding tools',
        icon: 'i-heroicons-cube-transparent'
    },
    {
        slug: 'language',
        name: 'Language',
        description: 'Programming languages and runtimes',
        icon: 'i-heroicons-command-line'
    },
    {
        slug: 'platform',
        name: 'Platform',
        description: 'Execution platforms and foundational services',
        icon: 'i-heroicons-rectangle-group'
    },
    {
        slug: 'general',
        name: 'General',
        description: 'General-purpose tooling and uncategorized entries',
        icon: 'i-heroicons-rectangle-stack'
    }
]

export const CATEGORY_META_MAP = CATEGORY_META.reduce<Record<string, CategoryMeta>>((acc, meta) => {
    acc[meta.slug] = meta
    return acc
}, {})

export function slugifyCategory(name: string) {
    return name.trim().toLowerCase().replace(/\s+/g, '-')
}

export function formatCategoryName(slug: string) {
    if (CATEGORY_META_MAP[slug]) {
        return CATEGORY_META_MAP[slug].name
    }
    return slug
        .split('-')
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
}

