import { motion } from 'framer-motion';
import { Box, Layers, GitBranch, Hash, FileCode, RotateCcw, Search, ZoomIn, ZoomOut, Move3D } from 'lucide-react';
import { ParsedProject, NodeType } from '@/lib/codeParser';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

interface VisualizerToolbarProps {
  project: ParsedProject;
  onReset: () => void;
  onSearch: (query: string) => void;
  visibleTypes: Set<NodeType>;
  onToggleType: (type: NodeType) => void;
  maxNodes?: number;
  onMaxNodesChange?: (value: number) => void;
  showAllConnections?: boolean;
  onShowConnectionsChange?: (value: boolean) => void;
  animationEnabled?: boolean;
  onAnimationChange?: (value: boolean) => void;
  visualizationMode?: 'type' | 'folder' | 'dependency';
  onVisualizationModeChange?: (mode: 'type' | 'folder' | 'dependency') => void;
}

const NODE_TYPES: { type: NodeType; label: string; icon: React.ReactNode; colorClass: string }[] = [
  { type: 'component', label: 'Components', icon: <Box className="w-3.5 h-3.5" />, colorClass: 'bg-node-component' },
  { type: 'page', label: 'Pages', icon: <Layers className="w-3.5 h-3.5" />, colorClass: 'bg-node-page' },
  { type: 'api', label: 'APIs', icon: <GitBranch className="w-3.5 h-3.5" />, colorClass: 'bg-node-api' },
  { type: 'hook', label: 'Hooks', icon: <FileCode className="w-3.5 h-3.5" />, colorClass: 'bg-node-hook' },
  { type: 'utility', label: 'Utils', icon: <Hash className="w-3.5 h-3.5" />, colorClass: 'bg-node-utility' },
];

export function VisualizerToolbar({
  project,
  onReset,
  onSearch,
  visibleTypes,
  onToggleType,
  maxNodes,
  onMaxNodesChange,
  showAllConnections,
  onShowConnectionsChange,
  animationEnabled,
  onAnimationChange,
  visualizationMode,
  onVisualizationModeChange,
}: VisualizerToolbarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="absolute top-4 left-4 right-4 z-40 flex items-center justify-between gap-4"
    >
      {/* Left side - Stats & Type filters */}
      <div className="flex items-center gap-3">
        {/* Stats badge */}
        <div className="px-4 py-2 rounded-lg bg-card/80 backdrop-blur border border-border">
          <span className="text-xs text-muted-foreground">
            <span className="text-foreground font-bold">{project.stats.totalFiles}</span> files ·{' '}
            <span className="text-foreground font-bold">{project.edges.length}</span> connections ·{' '}
            <span className="text-foreground font-bold">{project.stats.components + project.stats.pages + project.stats.apis}</span> modules
          </span>
        </div>

        {/* Type filters */}
        <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-card/80 backdrop-blur border border-border">
          {NODE_TYPES.map(({ type, label, icon, colorClass }) => {
            const count = project.files.filter((f) => f.type === type).length;
            if (count === 0) return null;

            const isVisible = visibleTypes.has(type);
            return (
              <button
                key={type}
                onClick={() => onToggleType(type)}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-all',
                  isVisible
                    ? 'bg-white/10 text-foreground'
                    : 'text-muted-foreground hover:text-foreground opacity-50'
                )}
                title={`${label}: ${count} files`}
              >
                <span
                  className={cn(
                    'w-2 h-2 rounded-full transition-opacity',
                    colorClass,
                    !isVisible && 'opacity-30'
                  )}
                />
                <span className="hidden sm:inline">{label}</span>
                <span className="text-muted-foreground">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center - Search */}
      <div className="flex-1 max-w-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9 h-9 bg-card/80 backdrop-blur border-border"
          />
        </div>
      </div>

      {/* Right side - Controls */}
      <div className="flex items-center gap-2">
        <div className="px-3 py-1.5 rounded-lg bg-card/80 backdrop-blur border border-border flex items-center gap-1 text-xs text-muted-foreground">
          <Move3D className="w-4 h-4" />
          <span className="hidden sm:inline">Drag to rotate · Scroll to zoom</span>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="bg-card/80 backdrop-blur"
        >
          <RotateCcw className="w-4 h-4 mr-1" />
          New Project
        </Button>
        
        {/* Performance Controls */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            className="bg-card/80 backdrop-blur flex items-center gap-2"
          >
            <Move3D className="w-4 h-4" />
            <span className="hidden sm:inline">Performance</span>
          </Button>
          
          {/* Dropdown for performance options */}
          <div className="absolute right-0 top-12 mt-2 w-64 p-3 rounded-lg bg-card/95 backdrop-blur border border-border shadow-lg z-50">
            <h3 className="text-sm font-semibold mb-2">Performance Settings</h3>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Max Nodes: {maxNodes?.toLocaleString() || project.stats.totalFiles}</span>
                  <span>{project.stats.totalFiles} total</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max={project.stats.totalFiles}
                  value={maxNodes || project.stats.totalFiles}
                  className="w-full"
                  onChange={(e) => onMaxNodesChange?.(parseInt(e.target.value))}
                  disabled={!onMaxNodesChange}
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>10</span>
                  <span>{project.stats.totalFiles}</span>
                </div>
              </div>
              
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Visualization Mode</label>
                <select
                  className="w-full p-2 rounded border border-border bg-background text-sm"
                  value={visualizationMode}
                  onChange={(e) => {
                    const mode = e.target.value as 'type' | 'folder' | 'dependency';
                    onVisualizationModeChange?.(mode);
                  }}
                  disabled={!onVisualizationModeChange}
                >
                  <option value="type">By Type</option>
                  <option value="folder">By Folder</option>
                  <option value="dependency">By Dependency</option>
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="connections"
                  defaultChecked={true}
                  className="mr-2"
                  onChange={(e) => onShowConnectionsChange?.(e.target.checked)}
                  disabled={!onShowConnectionsChange}
                />
                <label htmlFor="connections" className="text-xs">Show all connections</label>
              </div>
              
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="animations"
                  defaultChecked={true}
                  className="mr-2"
                  onChange={(e) => onAnimationChange?.(e.target.checked)}
                  disabled={!onAnimationChange}
                />
                <label htmlFor="animations" className="text-xs">Enable animations</label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Legend component for bottom of screen
export function VisualizerLegend() {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.3 }}
      className="absolute bottom-4 left-4 z-40"
    >
      <div className="px-4 py-3 rounded-lg bg-card/80 backdrop-blur border border-border">
        <p className="text-xs text-muted-foreground mb-2 font-medium">Node Types</p>
        <div className="flex flex-wrap gap-3">
          {NODE_TYPES.map(({ type, label, colorClass }) => (
            <div key={type} className="flex items-center gap-1.5">
              <span className={cn('w-3 h-3 rounded-full', colorClass)} />
              <span className="text-xs">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
