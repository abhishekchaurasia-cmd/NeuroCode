import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Github, Folder, FileCode, Loader2, AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface UploadZoneProps {
  onFilesSelected: (files: FileList) => void;
  onGitHubSubmit: (url: string) => void;
  isLoading: boolean;
  error: string | null;
  progress: number;
  onReset: () => void;
}

export function UploadZone({
  onFilesSelected,
  onGitHubSubmit,
  isLoading,
  error,
  progress,
  onReset,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [gitHubUrl, setGitHubUrl] = useState('');
  const [activeTab, setActiveTab] = useState<'drop' | 'github'>('drop');

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      if (e.dataTransfer.files.length > 0) {
        onFilesSelected(e.dataTransfer.files);
      }
    },
    [onFilesSelected]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        onFilesSelected(e.target.files);
      }
    },
    [onFilesSelected]
  );

  const handleGitHubSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (gitHubUrl.trim()) {
        onGitHubSubmit(gitHubUrl.trim());
      }
    },
    [gitHubUrl, onGitHubSubmit]
  );

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Tab Switcher */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('drop')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all duration-300',
            activeTab === 'drop'
              ? 'bg-primary/20 text-primary border border-primary/50 neon-glow'
              : 'bg-muted/50 text-muted-foreground border border-transparent hover:border-border'
          )}
        >
          <Folder className="w-5 h-5" />
          Drag & Drop
        </button>
        <button
          onClick={() => setActiveTab('github')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all duration-300',
            activeTab === 'github'
              ? 'bg-primary/20 text-primary border border-primary/50 neon-glow'
              : 'bg-muted/50 text-muted-foreground border border-transparent hover:border-border'
          )}
        >
          <Github className="w-5 h-5" />
          GitHub URL
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'drop' ? (
          <motion.div
            key="drop"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                'relative overflow-hidden rounded-xl border-2 border-dashed p-12 text-center transition-all duration-300',
                isDragging
                  ? 'border-primary bg-primary/10 scale-[1.02]'
                  : 'border-border hover:border-primary/50 bg-card/50',
                isLoading && 'pointer-events-none opacity-70'
              )}
            >
              {/* Animated border gradient */}
              <div className="absolute inset-0 opacity-50 pointer-events-none">
                <div
                  className={cn(
                    'absolute inset-0 rounded-xl',
                    isDragging && 'animate-pulse bg-gradient-to-r from-primary/20 via-accent/20 to-secondary/20'
                  )}
                />
              </div>

              <div className="relative z-10">
                {isLoading ? (
                  <div className="space-y-4">
                    <Loader2 className="w-16 h-16 mx-auto text-primary animate-spin" />
                    <p className="text-lg font-medium">Analyzing your code...</p>
                    <div className="w-full max-w-xs mx-auto bg-muted rounded-full h-2 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-primary via-accent to-secondary"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">{progress}% complete</p>
                  </div>
                ) : (
                  <>
                    <motion.div
                      animate={{ y: isDragging ? -5 : 0 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      <Upload
                        className={cn(
                          'w-16 h-16 mx-auto mb-4 transition-colors',
                          isDragging ? 'text-primary' : 'text-muted-foreground'
                        )}
                      />
                    </motion.div>
                    <h3 className="text-xl font-semibold mb-2">
                      {isDragging ? 'Drop your files here!' : 'Drop your project folder'}
                    </h3>
                    <p className="text-muted-foreground mb-6">
                      Drag & drop your React or Next.js project files
                    </p>
                    <div className="flex items-center justify-center gap-4">
                      <label>
                        <input
                          type="file"
                          multiple
                          // @ts-ignore - webkitdirectory is valid but not in types
                          webkitdirectory=""
                          directory=""
                          className="hidden"
                          onChange={handleFileInput}
                        />
                        <Button variant="outline" className="cursor-pointer" asChild>
                          <span>
                            <Folder className="w-4 h-4 mr-2" />
                            Select Folder
                          </span>
                        </Button>
                      </label>
                      <label>
                        <input
                          type="file"
                          multiple
                          accept=".js,.jsx,.ts,.tsx,.mjs,.cjs"
                          className="hidden"
                          onChange={handleFileInput}
                        />
                        <Button variant="outline" className="cursor-pointer" asChild>
                          <span>
                            <FileCode className="w-4 h-4 mr-2" />
                            Select Files
                          </span>
                        </Button>
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="github"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <form onSubmit={handleGitHubSubmit} className="space-y-4">
              <div className="relative">
                <Github className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="url"
                  placeholder="https://github.com/owner/repository"
                  value={gitHubUrl}
                  onChange={(e) => setGitHubUrl(e.target.value)}
                  className="pl-12 h-14 text-lg bg-card border-border focus:border-primary"
                  disabled={isLoading}
                />
              </div>
              <Button
                type="submit"
                className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-primary via-accent to-secondary hover:opacity-90 transition-opacity"
                disabled={isLoading || !gitHubUrl.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Fetching repository... {progress}%
                  </>
                ) : (
                  <>
                    <Github className="w-5 h-5 mr-2" />
                    Analyze Repository
                  </>
                )}
              </Button>
            </form>

            {/* Progress bar for GitHub */}
            {isLoading && (
              <div className="mt-4 w-full bg-muted rounded-full h-2 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary via-accent to-secondary"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error display */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-4 p-4 bg-destructive/10 border border-destructive/50 rounded-lg flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-destructive">{error}</p>
            </div>
            <button onClick={onReset} className="text-destructive hover:text-destructive/80">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Supported file types */}
      <p className="text-center text-xs text-muted-foreground mt-6">
        Supports: .js, .jsx, .ts, .tsx, .mjs, .cjs files from React & Next.js projects
      </p>
    </div>
  );
}
