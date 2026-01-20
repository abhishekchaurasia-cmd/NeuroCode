import { useState, useCallback } from 'react';
import { parseProject, parseProjectOptimized, parseProjectForLargeProjects, parseFilesFromDrop, fetchGitHubRepo, ParsedProject } from '@/lib/codeParser';

export type ParserStatus = 'idle' | 'loading' | 'parsing' | 'success' | 'error';

interface UseCodeParserReturn {
  status: ParserStatus;
  project: ParsedProject | null;
  error: string | null;
  progress: number;
  parseFromFiles: (files: FileList) => Promise<void>;
  parseFromGitHub: (url: string) => Promise<void>;
  reset: () => void;
}

export function useCodeParser(): UseCodeParserReturn {
  const [status, setStatus] = useState<ParserStatus>('idle');
  const [project, setProject] = useState<ParsedProject | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const parseFromFiles = useCallback(async (fileList: FileList) => {
    try {
      setStatus('loading');
      setError(null);
      setProgress(10);

      const files = await parseFilesFromDrop(fileList);
      setProgress(20);
      
      // Estimate project size to decide which parser to use
      const estimatedSize = files.reduce((sum, f) => sum + f.content.length, 0);
      const totalFiles = files.length;
      
      setStatus('parsing');
      
      let parsed: ParsedProject;
      if (totalFiles > 500) { // Use large project parser for very large projects
        // Use specialized parser for very large projects
        parsed = await parseProjectForLargeProjects(files, { 
          maxFiles: 2000, 
          maxFileSize: 1024 * 100, // 100KB max per file
          batchSize: 5 // Smaller batches for better responsiveness
        });
      } else if (estimatedSize > 1024 * 500 || totalFiles > 150) { // 500KB or 150+ files
        // Use optimized parser for large projects
        parsed = await parseProjectOptimized(files, { 
          maxFiles: 1000, 
          maxFileSize: 1024 * 100, // 100KB max per file
          batchSize: 15 // Increase batch size for better performance
        });
      } else {
        // Use regular parser for smaller projects
        parsed = parseProject(files);
      }
      
      setProgress(100);

      setProject(parsed);
      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse files');
      setStatus('error');
    }
  }, []);

  const parseFromGitHub = useCallback(async (url: string) => {
    try {
      setStatus('loading');
      setError(null);
      setProgress(5);

      const files = await fetchGitHubRepo(url);
      setProgress(30);
      
      // Estimate project size to decide which parser to use
      const estimatedSize = files.reduce((sum, f) => sum + f.content.length, 0);
      const totalFiles = files.length;
      
      setStatus('parsing');
      
      let parsed: ParsedProject;
      if (totalFiles > 500) { // Use large project parser for very large projects
        // Use specialized parser for very large projects
        parsed = await parseProjectForLargeProjects(files, { 
          maxFiles: 2000, 
          maxFileSize: 1024 * 100, // 100KB max per file
          batchSize: 5 // Smaller batches for better responsiveness
        });
      } else if (estimatedSize > 1024 * 500 || totalFiles > 150) { // 500KB or 150+ files
        // Use optimized parser for large projects
        parsed = await parseProjectOptimized(files, { 
          maxFiles: 1000, 
          maxFileSize: 1024 * 100, // 100KB max per file
          batchSize: 15 // Increase batch size for better performance
        });
      } else {
        // Use regular parser for smaller projects
        parsed = parseProject(files);
      }
      
      setProgress(100);

      setProject(parsed);
      setStatus('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch repository');
      setStatus('error');
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setProject(null);
    setError(null);
    setProgress(0);
  }, []);

  return {
    status,
    project,
    error,
    progress,
    parseFromFiles,
    parseFromGitHub,
    reset,
  };
}
