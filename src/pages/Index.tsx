import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Sparkles, Zap, Network } from 'lucide-react';
import { useCodeParser } from '@/hooks/useCodeParser';
import { UploadZone } from '@/components/UploadZone';
import { NeuralVisualizer } from '@/components/NeuralVisualizer';
import { DetailPanel } from '@/components/DetailPanel';
import { VisualizerToolbar, VisualizerLegend } from '@/components/VisualizerToolbar';
import { ParsedFile, NodeType } from '@/lib/codeParser';

const Index = () => {
  const { status, project, error, progress, parseFromFiles, parseFromGitHub, reset } = useCodeParser();
  const [selectedFile, setSelectedFile] = useState<ParsedFile | null>(null);
  const [visibleTypes, setVisibleTypes] = useState<Set<NodeType>>(
    new Set(['component', 'page', 'api', 'hook', 'utility', 'config', 'style', 'unknown'])
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [maxNodes, setMaxNodes] = useState<number>(200);
  const [showAllConnections, setShowAllConnections] = useState<boolean>(true);
  const [animationEnabled, setAnimationEnabled] = useState<boolean>(true);
  const [visualizationMode, setVisualizationMode] = useState<'type' | 'folder' | 'dependency'>('type');

  const handleToggleType = useCallback((type: NodeType) => {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    reset();
    setSelectedFile(null);
    setSearchQuery('');
  }, [reset]);

  const handleSelectFile = useCallback((file: ParsedFile | null) => {
    setSelectedFile(file);
  }, []);

  const filteredProject = project
    ? {
        ...project,
        files: project.files.filter(
          (f) =>
            visibleTypes.has(f.type) &&
            (searchQuery === '' ||
              f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              f.path.toLowerCase().includes(searchQuery.toLowerCase()))
        ),
        edges: project.edges.filter((e) => {
          const sourceFile = project.files.find((f) => f.id === e.source);
          const targetFile = project.files.find((f) => f.id === e.target);
          return (
            sourceFile &&
            targetFile &&
            visibleTypes.has(sourceFile.type) &&
            visibleTypes.has(targetFile.type)
          );
        }),
      }
    : null;

  const isVisualizerMode = status === 'success' && project;

  return (
    <div className="min-h-screen bg-background overflow-hidden relative">
      {/* Animated background grid */}
      <div className="absolute inset-0 cyber-grid opacity-30" />
      
      {/* Gradient overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-accent/5 pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] pointer-events-none" />

      <AnimatePresence mode="wait">
        {!isVisualizerMode ? (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6"
          >
            {/* Header */}
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-12"
            >
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/30 neon-glow">
                  <Brain className="w-10 h-10 text-primary" />
                </div>
              </div>
              <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary via-accent to-secondary neon-text">
                NeuroCode
              </h1>
              <p className="text-xl text-muted-foreground max-w-xl mx-auto">
                Visualize your React & Next.js codebase as an interactive 3D neural network
              </p>
            </motion.div>

            {/* Features */}
            <motion.div
              id="features"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap justify-center gap-4 mb-10"
            >
              {[
                { icon: <Network className="w-4 h-4" />, text: 'Import Dependencies' },
                { icon: <Zap className="w-4 h-4" />, text: 'Route Detection' },
                { icon: <Sparkles className="w-4 h-4" />, text: '3D Visualization' },
              ].map((feature, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 border border-border text-sm"
                >
                  <span className="text-primary">{feature.icon}</span>
                  {feature.text}
                </div>
              ))}
            </motion.div>

            {/* Upload Zone */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="w-full"
            >
              <UploadZone
                onFilesSelected={parseFromFiles}
                onGitHubSubmit={parseFromGitHub}
                isLoading={status === 'loading' || status === 'parsing'}
                error={error}
                progress={progress}
                onReset={reset}
              />
            </motion.div>

            {/* Footer hint */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-12 text-sm text-muted-foreground"
            >
              Try with any public GitHub repository or your local project files
            </motion.p>
          </motion.div>
        ) : (
          <motion.div
            key="visualizer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 h-screen w-full"
          >
            {/* Toolbar */}
            <VisualizerToolbar
              project={project}
              onReset={handleReset}
              onSearch={setSearchQuery}
              visibleTypes={visibleTypes}
              onToggleType={handleToggleType}
              maxNodes={maxNodes}
              onMaxNodesChange={setMaxNodes}
              showAllConnections={showAllConnections}
              onShowConnectionsChange={setShowAllConnections}
              animationEnabled={animationEnabled}
              onAnimationChange={setAnimationEnabled}
              visualizationMode={visualizationMode}
              onVisualizationModeChange={setVisualizationMode}
            />

            {/* 3D Visualization */}
            {filteredProject && (
              <NeuralVisualizer
                project={filteredProject}
                selectedFile={selectedFile}
                onSelectFile={handleSelectFile}
                maxNodes={maxNodes}
                showAllConnections={showAllConnections}
                animationEnabled={animationEnabled}
                visualizationMode={visualizationMode}
              />
            )}

            {/* Legend */}
            <VisualizerLegend />

            {/* Detail Panel */}
            <DetailPanel
              file={selectedFile}
              allFiles={project.files}
              onClose={() => setSelectedFile(null)}
              onSelectFile={handleSelectFile}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
