import fs from 'fs';
import path from 'path';

const dbPath = path.resolve('./db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

const categories = ['Frontend', 'Backend', 'DevOps', 'Mobile', 'Database', 'Security', 'AI', 'Cloud'];
const tags = ['JavaScript', 'TypeScript', 'Vue.js', 'Nuxt', 'React', 'Node.js', 'Tailwind CSS', 'Docker', 'Git', 'API Design', 'Python', 'AWS', 'test'];
const languages = ['JavaScript', 'TypeScript', 'Python', 'Go', 'Rust', 'Java', 'PHP'];
const types = ['Library', 'Framework', 'Tool', 'Language', 'Service'];
const licenses = ['MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 'ISC'];
const applicableScenarios = ['Web Development', 'Backend Services', 'System Programming', 'Data Science', 'Mobile Development'];
const securityRisks = ['Low', 'Medium', 'High'];

function getRandomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomTags(count) {
    const shuffled = [...tags].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

function generateLongContent(category, tool) {
    const sections = [
        `# Introduction to ${tool}\n\n${tool} is a powerful tool in the ${category} ecosystem. It has gained significant popularity among developers for its ease of use and robust feature set.\n\n## Key Features\n\n- **High Performance**: Optimized for speed and efficiency\n- **Developer-Friendly**: Intuitive API and comprehensive documentation\n- **Community Support**: Active community and regular updates\n- **Scalability**: Handles projects of any size\n\n`,

        `## Getting Started\n\n### Installation\n\nYou can install ${tool} using your preferred package manager:\n\n\`\`\`bash\nnpm install ${tool.toLowerCase().replace(/\s/g, '-')}\n# or\nyarn add ${tool.toLowerCase().replace(/\s/g, '-')}\n# or\npnpm add ${tool.toLowerCase().replace(/\s/g, '-')}\n\`\`\`\n\n### Basic Configuration\n\nCreate a configuration file in your project root:\n\n\`\`\`javascript\nmodule.exports = {\n  // Your ${tool} configuration\n  options: {\n    enabled: true,\n    mode: 'production'\n  }\n}\n\`\`\`\n\n`,

        `## Core Concepts\n\n### Architecture Overview\n\n${tool} follows a modular architecture that allows developers to use only the features they need. The core library is lightweight, with additional functionality available through plugins.\n\n### Main Components\n\n1. **Core Engine**: Handles the primary functionality\n2. **Plugin System**: Extensible architecture for custom features\n3. **CLI Tools**: Command-line interface for quick tasks\n4. **API Layer**: RESTful API for integration\n\n`,

        `## Advanced Usage\n\n### Performance Optimization\n\nTo get the best performance from ${tool}, consider these optimization strategies:\n\n- Enable caching mechanisms\n- Use lazy loading for large modules\n- Implement code splitting where appropriate\n- Monitor and profile your application regularly\n\n### Best Practices\n\n1. **Keep dependencies updated**: Regular updates ensure security and performance improvements\n2. **Follow coding standards**: Use linters and formatters\n3. **Write tests**: Maintain high test coverage\n4. **Document your code**: Clear documentation helps team collaboration\n\n`,

        `## Common Issues and Solutions\n\n### Troubleshooting\n\n**Issue**: Installation fails with dependency errors\n**Solution**: Clear your package manager cache and try again\n\n**Issue**: Performance degradation in production\n**Solution**: Enable production mode and minification\n\n**Issue**: Compatibility issues with other libraries\n**Solution**: Check the compatibility matrix in the official documentation\n\n## Conclusion\n\n${tool} is an excellent choice for ${category} projects. With its robust feature set, active community, and comprehensive documentation, it provides everything needed to build modern applications efficiently.`
    ]

    return sections.join('\n\n')
}

function generateReviews(tool) {
    const reviews = [];
    const reviewCount = Math.floor(Math.random() * 3) + 1;
    const userNames = ['DevUser', 'CodeMaster', 'TechExpert', 'BuilderPro', 'ScriptNinja'];
    const comments = [
        `Great tool for development! ${tool} has been a game-changer for our project.`,
        `Highly recommend ${tool}. The documentation is excellent and the community is very helpful.`,
        `Been using ${tool} for over a year now. Stable, reliable, and continuously improving.`,
        `The learning curve is reasonable and the productivity gains are significant with ${tool}.`,
        `${tool} integrates well with our existing stack. Very happy with this choice.`
    ];

    for (let i = 0; i < reviewCount; i++) {
        reviews.push({
            user: `${userNames[Math.floor(Math.random() * userNames.length)]}${Math.floor(Math.random() * 1000)}`,
            rating: Math.floor(Math.random() * 2) + 4, // 4-5 stars
            comment: comments[Math.floor(Math.random() * comments.length)],
            date: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000).toISOString()
        });
    }
    return reviews;
}

function generateEntries(count) {
    const entries = [];
    const versions = [];
    const tools = ['Vue', 'React', 'Angular', 'Svelte', 'Express', 'NestJS', 'Django', 'Flask', 'Docker', 'Kubernetes', 'PostgreSQL', 'MongoDB', 'Redis', 'AWS', 'Azure'];

    for (let i = 1; i <= count; i++) {
        const category = getRandomItem(categories);
        const tool = getRandomItem(tools);
        const entrySlug = `wiki-entry-${i}`;

        const entry = {
            slug: entrySlug,
            title: `${category} Guide: ${tool}`,
            content: generateLongContent(category, tool),
            category: category,
            tags: getRandomTags(3),
            authorId: 'user-' + Math.floor(Math.random() * 10),
            createdAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date().toISOString(),
            views: Math.floor(Math.random() * 10000),
            excerpt: `Learn about ${tool} in ${category}. This comprehensive guide covers installation, configuration, best practices, and advanced usage patterns.`,

            // Additional structured fields
            language: languages[Math.floor(Math.random() * languages.length)],
            type: types[Math.floor(Math.random() * types.length)],
            license: licenses[Math.floor(Math.random() * licenses.length)],
            stars: Math.floor(Math.random() * 50000),
            version: `${Math.floor(Math.random() * 5) + 1}.${Math.floor(Math.random() * 20)}.${Math.floor(Math.random() * 10)}`,
            comparison: `Compared to alternatives, ${tool} offers better ${['performance', 'developer experience', 'scalability', 'documentation'][Math.floor(Math.random() * 4)]}.`,
            dependencyTopology: `Depends on: ${getRandomTags(2).join(', ')}`,
            applicableScenarios: applicableScenarios[Math.floor(Math.random() * applicableScenarios.length)],
            reliabilityIndex: (Math.random() * 2 + 3).toFixed(1),
            securityRisk: securityRisks[Math.floor(Math.random() * securityRisks.length)],
            documentationUrl: `https://docs.${tool.toLowerCase().replace(/\s/g, '')}.io`,
            officialWebsiteUrl: `https://${tool.toLowerCase().replace(/\s/g, '')}.io`,
            forumUrl: `https://community.${tool.toLowerCase().replace(/\s/g, '')}.io`,
            tutorialVideoUrl: `https://youtube.com/watch?v=${Math.random().toString(36).substr(2, 11)}`,
            userProjectReviews: generateReviews(tool)
        };

        entries.push(entry);

        // Create initial version
        versions.push({
            entrySlug: entrySlug,
            version: 1,
            content: entry.content,
            authorId: entry.authorId,
            createdAt: entry.createdAt,
            changeLog: 'Initial creation'
        });
    }

    return { entries, versions };
}

// Replace all existing entries
const { entries, versions } = generateEntries(100);
db.entries = entries;
db.versions = versions;

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
console.log(`Generated ${entries.length} entries with rich content and written to db.json`);
