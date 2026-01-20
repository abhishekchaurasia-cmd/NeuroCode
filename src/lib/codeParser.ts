// Code parsing engine for extracting file relationships
export type NodeType = 'component' | 'page' | 'api' | 'utility' | 'hook' | 'config' | 'style' | 'unknown';
export interface ParsedFile {
  id: string;
  name: string;
  path: string;
  content: string;
  type: NodeType;
  imports: string[];
  exports: string[];
  dependencies: string[];
  isEntryPoint: boolean;
  size: number;
  lines: number;
}
export interface DependencyEdge {
  source: string;
  target: string;
  type: 'import' | 'route' | 'api-call';
}
export interface ParsedProject {
  files: ParsedFile[];
  edges: DependencyEdge[];
  stats: {
    totalFiles: number;
    components: number;
    pages: number;
    apis: number;
    utilities: number;
    hooks: number;
  };
}
// Detect file type based on path and content
function detectFileType(path: string, content: string): NodeType {
  const fileName = path.split('/').pop() || '';
  const lowerPath = path.toLowerCase();
  // API routes
  if (lowerPath.includes('/api/') || lowerPath.includes('/routes/') || lowerPath.includes('/endpoints/')) {
    return 'api';
  }
  // Pages/Routes
  if (
    lowerPath.includes('/pages/') ||
    lowerPath.includes('/app/') ||
    lowerPath.includes('/views/') ||
    lowerPath.includes('/screens/') ||
    lowerPath.match(/\/(page|layout|loading|error)\.(tsx?|jsx?)$/)
  ) {
    return 'page';
  }
  // Hooks
  if (fileName.startsWith('use') || lowerPath.includes('/hooks/')) {
    return 'hook';
  }
  // Config files
  if (
    fileName.includes('config') ||
    fileName.includes('.config.') ||
    fileName.includes('.env') ||
    fileName === 'tailwind.config.ts' ||
    fileName === 'next.config.js' ||
    fileName === 'vite.config.ts' ||
    fileName === 'webpack.config.js' ||
    fileName === 'babel.config.js'
  ) {
    return 'config';
  }
  // Style files
  if (fileName.endsWith('.css') || fileName.endsWith('.scss') || fileName.endsWith('.sass') || fileName.endsWith('.less') || fileName.endsWith('.styl')) {
    return 'style';
  }
  // Components - check for React patterns
  if (
    lowerPath.includes('/components/') ||
    lowerPath.includes('/ui/') ||
    lowerPath.includes('/widgets/') ||
    lowerPath.includes('/atoms/') ||
    lowerPath.includes('/molecules/') ||
    lowerPath.includes('/organisms/') ||
    content.includes('export default function') ||
    content.includes('export const') ||
    content.match(/return\s*\(\?\s*</) ||
    content.includes('React.FC') ||
    content.includes(': FC<')
  ) {
    return 'component';
  }
  // Services - for backend or API service files
  if (
    lowerPath.includes('/services/') ||
    lowerPath.includes('/api/') ||
    fileName.includes('service') ||
    fileName.includes('client')
  ) {
    return 'api';
  }
  // Utilities
  if (
    lowerPath.includes('/lib/') ||
    lowerPath.includes('/utils/') ||
    lowerPath.includes('/helpers/') ||
    lowerPath.includes('/shared/') ||
    lowerPath.includes('/common/') ||
    fileName.includes('util') ||
    fileName.includes('helper')
  ) {
    return 'utility';
  }
  return 'unknown';
}
// Extract imports from file content
function extractImports(content: string): string[] {
  const imports: string[] = [];
  // ES6 imports: import X from 'path'
  const es6Regex = /import\s+(?:(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+|\w+))*\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = es6Regex.exec(content)) !== null) {
    imports.push(match[1]);
  }
  // Dynamic imports: import('path')
  const dynamicRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }
  // Require statements: require('path')
  const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = requireRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }
  return [...new Set(imports)];
}
// Extract exports from file content
function extractExports(content: string): string[] {
  const exports: string[] = [];
  // Named exports: export { name } or export const name
  const namedExportRegex = /export\s+(?:const|let|var|function|class|async\s+function)\s+(\w+)/g;
  let match;
  while ((match = namedExportRegex.exec(content)) !== null) {
    exports.push(match[1]);
  }
  // Export { items }
  const exportListRegex = /export\s*\{([^}]+)\}/g;
  while ((match = exportListRegex.exec(content)) !== null) {
    const items = match[1].split(',').map(item => {
      const name = item.trim().split(/\s+as\s+/)[0].trim();
      return name;
    });
    exports.push(...items);
  }
  // Default export
  if (content.includes('export default')) {
    exports.push('default');
  }
  return [...new Set(exports.filter(e => e))];
}
// Resolve import path to actual file path
function resolveImportPath(importPath: string, currentFilePath: string, allFiles: Map<string, ParsedFile>): string | null {
  // Skip node_modules and external packages
  if (!importPath.startsWith('.') && !importPath.startsWith('@/') && !importPath.startsWith('~/')) {
    return null;
  }
  // Handle alias imports
  let resolvedPath = importPath;
  if (importPath.startsWith('@/')) {
    resolvedPath = importPath.replace('@/', 'src/');
  } else if (importPath.startsWith('~/')) {
    resolvedPath = importPath.replace('~/', '');
  } else if (importPath.startsWith('.')) {
    // Relative path resolution
    const currentDir = currentFilePath.split('/').slice(0, -1).join('/');
    const parts = importPath.split('/');
    const resultParts = currentDir.split('/').filter(Boolean);
    for (const part of parts) {
      if (part === '..') {
        resultParts.pop();
      } else if (part !== '.') {
        resultParts.push(part);
      }
    }
    resolvedPath = resultParts.join('/');
  }
  // Try to find matching file with various extensions
  const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx'];
  for (const ext of extensions) {
    const fullPath = resolvedPath + ext;
    if (allFiles.has(fullPath)) {
      return fullPath;
    }
  }
  return null;
}
// Main parsing function
export function parseProject(files: { path: string; content: string }[]): ParsedProject {
  const parsedFiles: ParsedFile[] = [];
  const fileMap = new Map<string, ParsedFile>();
  const edges: DependencyEdge[] = [];
  // First pass: parse all files
  for (const file of files) {
    // Only process JS/TS files
    if (!file.path.match(/\.(tsx?|jsx?|mjs|cjs)$/)) {
      continue;
    }
    const type = detectFileType(file.path, file.content);
    const imports = extractImports(file.content);
    const exports = extractExports(file.content);
    const parsed: ParsedFile = {
      id: file.path,
      name: file.path.split('/').pop() || file.path,
      path: file.path,
      content: file.content,
      type,
      imports,
      exports,
      dependencies: [],
      isEntryPoint: file.path.includes('index.') || file.path.includes('main.') || file.path.includes('app.'),
      size: file.content.length,
      lines: file.content.split('\n').length,
    };
    parsedFiles.push(parsed);
    fileMap.set(file.path, parsed);
  }
  // Second pass: resolve dependencies
  for (const file of parsedFiles) {
    for (const importPath of file.imports) {
      const resolvedPath = resolveImportPath(importPath, file.path, fileMap);
      if (resolvedPath) {
        file.dependencies.push(resolvedPath);
        edges.push({
          source: file.id,
          target: resolvedPath,
          type: 'import',
        });
      }
    }
  }
  // Calculate stats
  const stats = {
    totalFiles: parsedFiles.length,
    components: parsedFiles.filter(f => f.type === 'component').length,
    pages: parsedFiles.filter(f => f.type === 'page').length,
    apis: parsedFiles.filter(f => f.type === 'api').length,
    utilities: parsedFiles.filter(f => f.type === 'utility').length,
    hooks: parsedFiles.filter(f => f.type === 'hook').length,
  };
  return { files: parsedFiles, edges, stats };
}
// Parse files from FileList (drag & drop)
export async function parseFilesFromDrop(fileList: FileList): Promise<{ path: string; content: string }[]> {
  const files: { path: string; content: string }[] = [];
  const readFile = (file: File & { webkitRelativePath?: string }): Promise<{ path: string; content: string }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        // Use webkitRelativePath if available, otherwise just the name
        const path = file.webkitRelativePath || file.name;
        resolve({
          path,
          content: reader.result as string,
        });
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };
  const promises = Array.from(fileList).map(readFile);
  const results = await Promise.all(promises);
  return results;
}
// Fetch files from GitHub repository
export async function fetchGitHubRepo(repoUrl: string): Promise<{ path: string; content: string }[]> {
  // Extract owner and repo from URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    throw new Error('Invalid GitHub URL. Please use format: https://github.com/owner/repo');
  }
  const [, owner, repo] = match;
  const cleanRepo = repo.replace(/\.git$/, '');
  // Fetch repository tree
  const treeResponse = await fetch(
    `https://api.github.com/repos/${owner}/${cleanRepo}/git/trees/main?recursive=1`
  );
  if (!treeResponse.ok) {
    // Try 'master' branch if 'main' fails
    const masterResponse = await fetch(
      `https://api.github.com/repos/${owner}/${cleanRepo}/git/trees/master?recursive=1`
    );
    if (!masterResponse.ok) {
      throw new Error('Could not access repository. Make sure it\'s public and the URL is correct.');
    }
    const data = await masterResponse.json();
    return fetchFilesFromTree(owner, cleanRepo, data.tree);
  }
  const data = await treeResponse.json();
  return fetchFilesFromTree(owner, cleanRepo, data.tree);
}
async function fetchFilesFromTree(
  owner: string,
  repo: string,
  tree: { path: string; type: string }[]
): Promise<{ path: string; content: string }[]> {
  // Filter for JS/TS files only
  const codeFiles = tree.filter(
    item =>
      item.type === 'blob' &&
      item.path.match(/\.(tsx?|jsx?|mjs|cjs|css)$/) &&
      !item.path.includes('node_modules') &&
      !item.path.includes('.next') &&
      !item.path.includes('dist') &&
      !item.path.includes('build')
  );
  // Limit to prevent rate limiting
  const filesToFetch = codeFiles.slice(0, 100);
  const files: { path: string; content: string }[] = [];
  for (const file of filesToFetch) {
    try {
      const response = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/main/${file.path}`
      );
      if (response.ok) {
        const content = await response.text();
        files.push({ path: file.path, content });
      }
    } catch (e) {
      // Skip files that can't be fetched
      console.warn(`Could not fetch ${file.path}`);
    }
  }
  return files;
}
// Optimized parser that processes files in batches to improve performance
export async function parseProjectOptimized(
  files: { path: string; content: string }[],
  options: {
    maxFileSize?: number; // in bytes
    maxFiles?: number;
    batchSize?: number;
    enableClustering?: boolean;
  } = {}
): Promise<ParsedProject> {
  const { 
    maxFileSize = 1024 * 100, // 100KB default max file size
    maxFiles = 1000, // Increased default max files
    batchSize = 10,
    enableClustering = false 
  } = options;
  // Filter out large files and limit number of files
  const filteredFiles = files
    .filter(file => file.content.length <= maxFileSize)
    .slice(0, maxFiles);
  const parsedFiles: ParsedFile[] = [];
  const fileMap = new Map<string, ParsedFile>();
  const edges: DependencyEdge[] = [];
  // Process files in batches to keep UI responsive
  for (let i = 0; i < filteredFiles.length; i += batchSize) {
    const batch = filteredFiles.slice(i, i + batchSize);
    for (const file of batch) {
      // Only process JS/TS files
      if (!file.path.match(/\.(tsx?|jsx?|mjs|cjs)$/)) {
        continue;
      }
      const type = detectFileType(file.path, file.content);
      const imports = extractImports(file.content);
      const exports = extractExports(file.content);
      const parsed: ParsedFile = {
        id: file.path,
        name: file.path.split('/').pop() || file.path,
        path: file.path,
        content: file.content,
        type,
        imports,
        exports,
        dependencies: [],
        isEntryPoint: file.path.includes('index.') || file.path.includes('main.') || file.path.includes('app.'),
        size: file.content.length,
        lines: file.content.split('\n').length,
      };
      parsedFiles.push(parsed);
      fileMap.set(file.path, parsed);
    }
    // Yield to the main thread to keep UI responsive
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  // Second pass: resolve dependencies
  for (const file of parsedFiles) {
    for (const importPath of file.imports) {
      const resolvedPath = resolveImportPath(importPath, file.path, fileMap);
      if (resolvedPath) {
        file.dependencies.push(resolvedPath);
        edges.push({
          source: file.id,
          target: resolvedPath,
          type: 'import',
        });
      }
    }
  }
  // Calculate stats
  const stats = {
    totalFiles: parsedFiles.length,
    components: parsedFiles.filter(f => f.type === 'component').length,
    pages: parsedFiles.filter(f => f.type === 'page').length,
    apis: parsedFiles.filter(f => f.type === 'api').length,
    utilities: parsedFiles.filter(f => f.type === 'utility').length,
    hooks: parsedFiles.filter(f => f.type === 'hook').length,
  };
  return { files: parsedFiles, edges, stats };
}
// Enhanced parser with more detailed analysis
export async function parseProjectWithAnalysis(
  files: { path: string; content: string }[],
  options: {
    maxFileSize?: number; // in bytes
    maxFiles?: number;
    batchSize?: number;
    enableClustering?: boolean;
  } = {}
): Promise<ParsedProject> {
  const { 
    maxFileSize = 1024 * 100, // 100KB default max file size
    maxFiles = 1000, // Increased default max files
    batchSize = 10,
    enableClustering = false 
  } = options;
  // Filter out large files and limit number of files
  const filteredFiles = files
    .filter(file => file.content.length <= maxFileSize)
    .slice(0, maxFiles);
  const parsedFiles: ParsedFile[] = [];
  const fileMap = new Map<string, ParsedFile>();
  const edges: DependencyEdge[] = [];
  // Process files in batches to keep UI responsive
  for (let i = 0; i < filteredFiles.length; i += batchSize) {
    const batch = filteredFiles.slice(i, i + batchSize);
    for (const file of batch) {
      // Only process JS/TS files
      if (!file.path.match(/\.(tsx?|jsx?|mjs|cjs)$/)) {
        continue;
      }
      const type = detectFileType(file.path, file.content);
      const imports = extractImports(file.content);
      const exports = extractExports(file.content);
      const parsed: ParsedFile = {
        id: file.path,
        name: file.path.split('/').pop() || file.path,
        path: file.path,
        content: file.content,
        type,
        imports,
        exports,
        dependencies: [],
        isEntryPoint: file.path.includes('index.') || file.path.includes('main.') || file.path.includes('app.'),
        size: file.content.length,
        lines: file.content.split('\n').length,
      };
      parsedFiles.push(parsed);
      fileMap.set(file.path, parsed);
    }
    // Yield to the main thread to keep UI responsive
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  // Second pass: resolve dependencies
  for (const file of parsedFiles) {
    for (const importPath of file.imports) {
      const resolvedPath = resolveImportPath(importPath, file.path, fileMap);
      if (resolvedPath) {
        file.dependencies.push(resolvedPath);
        edges.push({
          source: file.id,
          target: resolvedPath,
          type: 'import',
        });
      }
    }
  }
  // Calculate stats
  const stats = {
    totalFiles: parsedFiles.length,
    components: parsedFiles.filter(f => f.type === 'component').length,
    pages: parsedFiles.filter(f => f.type === 'page').length,
    apis: parsedFiles.filter(f => f.type === 'api').length,
    utilities: parsedFiles.filter(f => f.type === 'utility').length,
    hooks: parsedFiles.filter(f => f.type === 'hook').length,
  };
  return { files: parsedFiles, edges, stats };
}
// Parser specifically optimized for very large projects
export async function parseProjectForLargeProjects(
  files: { path: string; content: string }[],
  options: {
    maxFileSize?: number; // in bytes
    maxFiles?: number;
    batchSize?: number;
    enableClustering?: boolean;
  } = {}
): Promise<ParsedProject> {
  const { 
    maxFileSize = 1024 * 100, // 100KB default max file size
    maxFiles = 2000, // Much higher default for large projects
    batchSize = 5, // Smaller batches for better responsiveness
    enableClustering = false 
  } = options;
  // Filter out large files and limit number of files
  const filteredFiles = files
    .filter(file => file.content.length <= maxFileSize)
    .slice(0, maxFiles);
  const parsedFiles: ParsedFile[] = [];
  const fileMap = new Map<string, ParsedFile>();
  const edges: DependencyEdge[] = [];
  // Process files in smaller batches to keep UI responsive
  for (let i = 0; i < filteredFiles.length; i += batchSize) {
    const batch = filteredFiles.slice(i, i + batchSize);
    for (const file of batch) {
      // Only process JS/TS files
      if (!file.path.match(/\.(tsx?|jsx?|mjs|cjs)$/)) {
        continue;
      }
      const type = detectFileType(file.path, file.content);
      const imports = extractImports(file.content);
      const exports = extractExports(file.content);
      const parsed: ParsedFile = {
        id: file.path,
        name: file.path.split('/').pop() || file.path,
        path: file.path,
        content: file.content,
        type,
        imports,
        exports,
        dependencies: [],
        isEntryPoint: file.path.includes('index.') || file.path.includes('main.') || file.path.includes('app.'),
        size: file.content.length,
        lines: file.content.split('\n').length,
      };
      parsedFiles.push(parsed);
      fileMap.set(file.path, parsed);
    }
    // Yield to the main thread more frequently for better responsiveness
    await new Promise(resolve => setTimeout(resolve, 1));
  }
  // Second pass: resolve dependencies
  for (const file of parsedFiles) {
    for (const importPath of file.imports) {
      const resolvedPath = resolveImportPath(importPath, file.path, fileMap);
      if (resolvedPath) {
        file.dependencies.push(resolvedPath);
        edges.push({
          source: file.id,
          target: resolvedPath,
          type: 'import',
        });
      }
    }
  }
  // Calculate stats
  const stats = {
    totalFiles: parsedFiles.length,
    components: parsedFiles.filter(f => f.type === 'component').length,
    pages: parsedFiles.filter(f => f.type === 'page').length,
    apis: parsedFiles.filter(f => f.type === 'api').length,
    utilities: parsedFiles.filter(f => f.type === 'utility').length,
    hooks: parsedFiles.filter(f => f.type === 'hook').length,
  };
  return { files: parsedFiles, edges, stats };
}
