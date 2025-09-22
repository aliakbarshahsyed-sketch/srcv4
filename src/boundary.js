// boundary.js - Campus Boundary Management

import {
  Cartesian3,
  Color,
  PolygonHierarchy,
  HeightReference
} from "cesium";
import { campusBoundary } from './config.js';

let boundaryEntity = null;

// Create campus boundary visualization
export function createBoundaryVisualization(viewer) {
  if (boundaryEntity) {
    viewer.entities.remove(boundaryEntity);
  }

  const positions = campusBoundary.map(coord => Cartesian3.fromDegrees(coord[0], coord[1]));
  
  boundaryEntity = viewer.entities.add({
    id: "campus-boundary",
    name: "DCU Campus Boundary",
    polygon: {
      hierarchy: new PolygonHierarchy(positions),
      material: Color.CYAN.withAlpha(0.3),
      outline: true,
      outlineColor: Color.BLUE,
      outlineWidth: 3,
      height: 0,
      heightReference: HeightReference.CLAMP_TO_GROUND,
    },
    description: "Dublin City University Campus Boundary"
  });

  console.log("🗺️ Campus boundary visualization created");
  
  // Return the boundary entity so it can be controlled
  return boundaryEntity;
}