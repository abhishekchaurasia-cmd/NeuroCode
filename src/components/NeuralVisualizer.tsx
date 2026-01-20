import { useMemo, useRef, useState, useCallback } from 'react';
import { Canvas, useFrame, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Text, Billboard, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ParsedProject, ParsedFile, NodeType } from '@/lib/codeParser';

// Colors for different node types (matching design system)
const NODE_COLORS: Record<NodeType, string> = {
  component: '#00d4ff', // neon-cyan
  page: '#a855f7', // neon-purple
  api: '#fbbf24', // neon-yellow
  utility: '#22c55e', // neon-green
  hook: '#ec4899', // neon-magenta
  config: '#f97316', // neon-orange
  style: '#3b82f6', // neon-blue
  unknown: '#6b7280', // gray
};

interface NodePosition {
  file: ParsedFile;
  position: THREE.Vector3;
}

// Calculate positions for nodes in a 3D space
function calculateNodePositions(files: ParsedFile[]): NodePosition[] {
  const positions: NodePosition[] = [];
  
  // Group files by type
  const typeGroups: Record<NodeType, ParsedFile[]> = {
    component: [],
    page: [],
    api: [],
    utility: [],
    hook: [],
    config: [],
    style: [],
    unknown: [],
  };

  files.forEach((file) => {
    typeGroups[file.type].push(file);
  });
  
  // Calculate how many file types actually exist in this project
  const existingTypes = Object.entries(typeGroups)
    .filter(([_, files]) => files.length > 0)
    .map(([type, _]) => type as NodeType);
  
  // Calculate angle spacing based on actual types present
  const angleStep = existingTypes.length > 0 ? (2 * Math.PI) / existingTypes.length : 0;
  
  // Position each group in a different region based on actual types present
  const typeAngles: Partial<Record<NodeType, number>> = {};
  const typeRadius: Partial<Record<NodeType, number>> = {};
  
  existingTypes.forEach((type, index) => {
    typeAngles[type] = index * angleStep;
    
    // Adjust radius based on the type and number of files
    const baseRadius = type === 'page' ? 8 : 
                     type === 'api' ? 10 : 
                     type === 'component' ? 6 : 
                     type === 'hook' ? 12 : 
                     type === 'utility' ? 14 : 
                     type === 'config' ? 16 : 
                     type === 'style' ? 18 : 20;
    typeRadius[type] = baseRadius;
  });

  Object.entries(typeGroups).forEach(([type, typeFiles]) => {
    if (typeFiles.length === 0) return; // Skip empty types
    
    const baseAngle = typeAngles[type as NodeType] || 0;
    const baseRadius = typeRadius[type as NodeType] || 20;

    typeFiles.forEach((file, index) => {
      // Adjust spiral spacing based on number of files in this type
      const filesInType = typeFiles.length;
      const spiralSpacing = Math.min(0.3, 20 / Math.max(filesInType, 1));
      
      // Spread files in a spiral pattern around the type's region
      const spiralAngle = baseAngle + (index * spiralSpacing);
      const spiralRadius = baseRadius + (index * 0.3);
      
      // Create a more 3D distribution
      const height = (index % 3 - 1) * 5; // Vary height in layers

      const x = Math.cos(spiralAngle) * spiralRadius;
      const z = Math.sin(spiralAngle) * spiralRadius;
      const y = height;

      positions.push({
        file,
        position: new THREE.Vector3(x, y, z),
      });
    });
  });

  return positions;
}

// Calculate positions based on folder structure
function calculateNodePositionsByFolder(files: ParsedFile[]): NodePosition[] {
  const positions: NodePosition[] = [];
  
  // Group files by folder
  const folderGroups: Record<string, ParsedFile[]> = {};
  
  files.forEach(file => {
    const folder = file.path.substring(0, file.path.lastIndexOf('/')) || 'root';
    if (!folderGroups[folder]) {
      folderGroups[folder] = [];
    }
    folderGroups[folder].push(file);
  });
  
  // Calculate how many folders exist
  const folders = Object.keys(folderGroups);
  const angleStep = folders.length > 0 ? (2 * Math.PI) / folders.length : 0;
  
  // Position each folder group in a different region
  const folderAngles: Record<string, number> = {};
  const folderRadius: Record<string, number> = {};
  
  folders.forEach((folder, index) => {
    folderAngles[folder] = index * angleStep;
    
    // Adjust radius based on folder size
    const baseRadius = 8 + (folderGroups[folder].length * 0.1);
    folderRadius[folder] = Math.min(baseRadius, 20);
  });

  Object.entries(folderGroups).forEach(([folder, folderFiles]) => {
    const baseAngle = folderAngles[folder] || 0;
    const baseRadius = folderRadius[folder] || 20;

    folderFiles.forEach((file, index) => {
      // Adjust spiral spacing based on number of files in this folder
      const filesInFolder = folderFiles.length;
      const spiralSpacing = Math.min(0.3, 20 / Math.max(filesInFolder, 1));
      
      // Spread files in a spiral pattern around the folder's region
      const spiralAngle = baseAngle + (index * spiralSpacing);
      const spiralRadius = baseRadius + (index * 0.3);
      
      // Create a more 3D distribution
      const height = (index % 3 - 1) * 5; // Vary height in layers

      const x = Math.cos(spiralAngle) * spiralRadius;
      const z = Math.sin(spiralAngle) * spiralRadius;
      const y = height;

      positions.push({
        file,
        position: new THREE.Vector3(x, y, z),
      });
    });
  });

  return positions;
}

// Calculate positions based on dependency structure
function calculateNodePositionsByDependency(files: ParsedFile[]): NodePosition[] {
  // For dependency-based visualization, we'll position files based on their dependency depth
  // Files with no dependencies (entry points) will be at the center
  // Files with more dependencies will be positioned further out
  
  const positions: NodePosition[] = [];
  
  // Create a dependency graph to determine depth
  const dependencyCount: Record<string, number> = {};
  
  files.forEach(file => {
    dependencyCount[file.id] = file.dependencies.length;
  });
  
  // Sort files by dependency count
  const sortedFiles = [...files].sort((a, b) => dependencyCount[a.id] - dependencyCount[b.id]);
  
  sortedFiles.forEach((file, index) => {
    // Calculate position based on dependency count and index
    const dependencyLevel = dependencyCount[file.id];
    
    // Use polar coordinates with radius based on dependency level
    const radius = 5 + (dependencyLevel * 2);
    const angle = (index / sortedFiles.length) * Math.PI * 2;
    
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = (dependencyLevel % 3 - 1) * 5; // Vary height by dependency level
    
    positions.push({
      file,
      position: new THREE.Vector3(x, y, z),
    });
  });
  
  return positions;
}

// Individual node component
interface NeuronNodeProps {
  file: ParsedFile;
  position: THREE.Vector3;
  isSelected: boolean;
  isConnected: boolean;
  onSelect: (file: ParsedFile) => void;
  animationEnabled: boolean;
}

function NeuronNode({ file, position, isSelected, isConnected, onSelect, animationEnabled }: NeuronNodeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = NODE_COLORS[file.type];
  const baseSize = 0.3 + (file.lines / 500) * 0.3; // Size based on file lines

  useFrame((state) => {
    if (meshRef.current) {
      if (animationEnabled) {
        // Subtle floating animation
        meshRef.current.position.y = position.y + Math.sin(state.clock.elapsedTime + position.x) * 0.1;
        
        // Pulse when selected or hovered
        const scale = isSelected ? 1.5 : hovered ? 1.2 : 1;
        meshRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.1);
      } else {
        // Set static position when animations are disabled
        meshRef.current.position.y = position.y;
      }
    }
    if (glowRef.current) {
      if (animationEnabled) {
        glowRef.current.position.y = position.y + Math.sin(state.clock.elapsedTime + position.x) * 0.1;
        // Glow pulse
        const glowScale = (isSelected || hovered ? 2.5 : 2) + Math.sin(state.clock.elapsedTime * 2) * 0.2;
        glowRef.current.scale.set(glowScale, glowScale, glowScale);
      } else {
        // Static glow when animations are disabled
        glowRef.current.position.y = position.y;
        const staticGlowScale = isSelected || hovered ? 2.5 : 2;
        glowRef.current.scale.set(staticGlowScale, staticGlowScale, staticGlowScale);
      }
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity = 
        isSelected ? 0.4 : hovered ? 0.3 : isConnected ? 0.2 : 0.1;
    }
  });

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(file);
  }, [file, onSelect]);

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Glow sphere */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[baseSize * 2, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.1} />
      </mesh>
      
      {/* Main node sphere */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[baseSize, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 1 : hovered ? 0.7 : 0.3}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Label */}
      {(hovered || isSelected) && (
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <Text
            position={[0, baseSize + 0.5, 0]}
            fontSize={0.4}
            color={color}
            anchorX="center"
            anchorY="bottom"
            outlineWidth={0.02}
            outlineColor="#000000"
          >
            {file.name}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

// Connection lines between nodes
interface ConnectionLinesProps {
  nodePositions: Map<string, THREE.Vector3>;
  edges: { source: string; target: string }[];
  selectedId: string | null;
  showAllConnections?: boolean;
}

function ConnectionLines({ nodePositions, edges, selectedId, showAllConnections = true }: ConnectionLinesProps) {
  const lines = useMemo(() => {
    if (!showAllConnections) return [];
    
    return edges.map((edge, index) => {
      const sourcePos = nodePositions.get(edge.source);
      const targetPos = nodePositions.get(edge.target);
      
      if (!sourcePos || !targetPos) return null;

      const isHighlighted = selectedId === edge.source || selectedId === edge.target;
      const color = isHighlighted ? '#a855f7' : '#4a4a5a';
      const opacity = isHighlighted ? 0.8 : 0.2;

      // Create curved line with control point
      const midPoint = new THREE.Vector3()
        .addVectors(sourcePos, targetPos)
        .multiplyScalar(0.5);
      midPoint.y += 2; // Curve upward

      const curve = new THREE.QuadraticBezierCurve3(sourcePos, midPoint, targetPos);
      const points = curve.getPoints(20);

      return (
        <Line
          key={`${edge.source}-${edge.target}-${index}`}
          points={points}
          color={color}
          lineWidth={isHighlighted ? 2 : 1}
          transparent
          opacity={opacity}
        />
      );
    }).filter(Boolean);
  }, [nodePositions, edges, selectedId, showAllConnections]);

  return <>{lines}</>;
}

// Floating particles for atmosphere
function FloatingParticles() {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 500;

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#a855f7"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

// Main visualization component
interface NeuralVisualizerProps {
  project: ParsedProject;
  selectedFile: ParsedFile | null;
  onSelectFile: (file: ParsedFile | null) => void;
  maxNodes?: number;
  showAllConnections?: boolean;
  animationEnabled?: boolean;
  visualizationMode?: 'type' | 'folder' | 'dependency'; // Different visualization modes
}

function Scene({ project, selectedFile, onSelectFile, maxNodes, showAllConnections = true, animationEnabled = true, visualizationMode = 'type' }: NeuralVisualizerProps) {
  // Limit the number of nodes based on performance settings
  const limitedFiles = useMemo(() => {
    if (maxNodes && project.files.length > maxNodes) {
      return project.files.slice(0, maxNodes);
    }
    return project.files;
  }, [project.files, maxNodes]);
  
  const nodePositions = useMemo(() => {
    switch(visualizationMode) {
      case 'folder':
        return calculateNodePositionsByFolder(limitedFiles);
      case 'dependency':
        return calculateNodePositionsByDependency(limitedFiles);
      case 'type':
      default:
        return calculateNodePositions(limitedFiles);
    }
  }, [limitedFiles, visualizationMode]);
  
  const positionMap = useMemo(() => {
    const map = new Map<string, THREE.Vector3>();
    nodePositions.forEach(({ file, position }) => {
      map.set(file.id, position);
    });
    return map;
  }, [nodePositions]);

  const connectedIds = useMemo(() => {
    if (!selectedFile) return new Set<string>();
    const ids = new Set<string>();
    project.edges.forEach((edge) => {
      if (edge.source === selectedFile.id) ids.add(edge.target);
      if (edge.target === selectedFile.id) ids.add(edge.source);
    });
    return ids;
  }, [selectedFile, project.edges]);

  const handleBackgroundClick = useCallback(() => {
    onSelectFile(null);
  }, [onSelectFile]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#a855f7" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#00d4ff" />
      <pointLight position={[0, 20, 0]} intensity={0.8} color="#ec4899" />

      {/* Background click handler */}
      <mesh position={[0, 0, -50]} onClick={handleBackgroundClick}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Floating particles */}
      <FloatingParticles />

      {/* Connection lines */}
      {showAllConnections && (
        <ConnectionLines
          nodePositions={positionMap}
          edges={project.edges}
          selectedId={selectedFile?.id || null}
        />
      )}

      {/* Nodes */}
      {nodePositions.map(({ file, position }) => (
        <NeuronNode
          key={file.id}
          file={file}
          position={position}
          isSelected={selectedFile?.id === file.id}
          isConnected={connectedIds.has(file.id)}
          onSelect={onSelectFile}
          animationEnabled={animationEnabled}
        />
      ))}

      {/* Camera controls */}
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={5}
        maxDistance={Math.max(50, Math.min(project.files.length * 0.2, 200))} // Cap max distance for huge projects
        autoRotate={animationEnabled && !selectedFile}
        autoRotateSpeed={0.5}
        zoomSpeed={0.6}
        panSpeed={0.8}
        rotateSpeed={0.8}
      />
    </>
  );
}

export function NeuralVisualizer({ project, selectedFile, onSelectFile, maxNodes, showAllConnections, animationEnabled, visualizationMode }: NeuralVisualizerProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 10, 25], fov: 60 }}
        style={{ background: 'transparent' }}
        gl={{ antialias: true, alpha: true }}
      >
        <Scene 
          project={project} 
          selectedFile={selectedFile} 
          onSelectFile={onSelectFile} 
          maxNodes={maxNodes}
          showAllConnections={showAllConnections}
          animationEnabled={animationEnabled}
          visualizationMode={visualizationMode}
        />
      </Canvas>
    </div>
  );
}
