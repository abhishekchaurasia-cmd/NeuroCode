/// <reference types="three" />

import { Object3DNode, MaterialNode } from '@react-three/fiber';
import { Line2, LineMaterial, LineGeometry } from 'three-stdlib';

declare module '@react-three/fiber' {
  interface ThreeElements {
    line2: Object3DNode<Line2, typeof Line2>;
    lineMaterial: MaterialNode<LineMaterial, typeof LineMaterial>;
    lineGeometry: Object3DNode<LineGeometry, typeof LineGeometry>;
  }
}
