import { motion, AnimatePresence } from 'framer-motion';
import { X, FileCode, ArrowRight, ArrowLeft, Layers, GitBranch, Hash, Box } from 'lucide-react';
import { ParsedFile, NodeType } from '@/lib/codeParser';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DetailPanelProps {
  file: ParsedFile | null;
  allFiles: ParsedFile[];
  onClose: () => void;
  onSelectFile: (file: ParsedFile) => void;
}

const NODE_TYPE_INFO: Record<NodeType, { label: string; icon: React.ReactNode; colorClass: string }> = {
  component: { label: 'Component', icon: <Box className="w-4 h-4" />, colorClass: 'text-node-component' },
  page: { label: 'Page/Route', icon: <Layers className="w-4 h-4" />, colorClass: 'text-node-page' },
  api: { label: 'API Endpoint', icon: <GitBranch className="w-4 h-4" />, colorClass: 'text-node-api' },
  utility: { label: 'Utility', icon: <Hash className="w-4 h-4" />, colorClass: 'text-node-utility' },
  hook: { label: 'Hook', icon: <FileCode className="w-4 h-4" />, colorClass: 'text-node-hook' },
  config: { label: 'Config', icon: <FileCode className="w-4 h-4" />, colorClass: 'text-neon-orange' },
  style: { label: 'Style', icon: <FileCode className="w-4 h-4" />, colorClass: 'text-neon-blue' },
  unknown: { label: 'Unknown', icon: <FileCode className="w-4 h-4" />, colorClass: 'text-muted-foreground' },
};

export function DetailPanel({ file, allFiles, onClose, onSelectFile }: DetailPanelProps) {
  const typeInfo = file ? NODE_TYPE_INFO[file.type] : null;

  // Find files that import this file (importers)
  const importedBy = allFiles.filter((f) => f.dependencies.includes(file?.id || ''));

  // Find files that this file depends on
  const dependsOn = allFiles.filter((f) => file?.dependencies.includes(f.id));

  return (
    <AnimatePresence>
      {file && (
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="absolute top-0 right-0 h-full w-96 bg-card/95 backdrop-blur-xl border-l border-border shadow-2xl z-50"
        >
          {/* Header */}
          <div className="p-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className={cn('flex items-center gap-2 text-sm font-medium', typeInfo?.colorClass)}>
                  {typeInfo?.icon}
                  <span>{typeInfo?.label}</span>
                </div>
                <h2 className="text-lg font-bold mt-1 truncate">{file.name}</h2>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{file.path}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  Folder: {file.path.substring(0, file.path.lastIndexOf('/')) || 'root'}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <ScrollArea className="h-[calc(100%-80px)]">
            <div className="p-4 space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Lines</p>
                  <p className="text-xl font-bold text-primary">{file.lines}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">Size</p>
                  <p className="text-xl font-bold text-secondary">
                    {(file.size / 1024).toFixed(1)}KB
                  </p>
                </div>
              </div>

              {/* Exports */}
              {file.exports.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ArrowRight className="w-4 h-4 text-neon-green" />
                    Exports ({file.exports.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {file.exports.map((exp) => (
                      <span
                        key={exp}
                        className="px-2 py-1 text-xs rounded bg-neon-green/10 text-neon-green border border-neon-green/30"
                      >
                        {exp}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Dependencies (imports) */}
              {dependsOn.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ArrowLeft className="w-4 h-4 text-neon-cyan" />
                    Depends On ({dependsOn.length})
                  </h3>
                  <div className="space-y-1">
                    {dependsOn.map((dep) => {
                      const depTypeInfo = NODE_TYPE_INFO[dep.type];
                      return (
                        <button
                          key={dep.id}
                          onClick={() => onSelectFile(dep)}
                          className="w-full flex items-center gap-2 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors text-left"
                        >
                          <span className={depTypeInfo.colorClass}>{depTypeInfo.icon}</span>
                          <span className="text-sm truncate flex-1">{dep.name}</span>
                          <ArrowRight className="w-3 h-3 text-muted-foreground" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Imported By */}
              {importedBy.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ArrowRight className="w-4 h-4 text-neon-magenta" />
                    Imported By ({importedBy.length})
                  </h3>
                  <div className="space-y-1">
                    {importedBy.map((imp) => {
                      const impTypeInfo = NODE_TYPE_INFO[imp.type];
                      return (
                        <button
                          key={imp.id}
                          onClick={() => onSelectFile(imp)}
                          className="w-full flex items-center gap-2 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors text-left"
                        >
                          <span className={impTypeInfo.colorClass}>{impTypeInfo.icon}</span>
                          <span className="text-sm truncate flex-1">{imp.name}</span>
                          <ArrowRight className="w-3 h-3 text-muted-foreground" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Raw imports list */}
              {file.imports.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">All Imports ({file.imports.length})</h3>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border max-h-40 overflow-auto">
                    <code className="text-xs space-y-1 block">
                      {file.imports.map((imp, i) => (
                        <div key={i} className="text-muted-foreground">
                          {imp}
                        </div>
                      ))}
                    </code>
                  </div>
                </div>
              )}

              {/* Code preview */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Code Preview</h3>
                <div className="p-3 rounded-lg bg-muted/30 border border-border max-h-60 overflow-auto">
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono">
                    {file.content.slice(0, 1000)}
                    {file.content.length > 1000 && '\n\n... (truncated)'}
                  </pre>
                </div>
              </div>
            </div>
          </ScrollArea>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
