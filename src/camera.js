// camera.js - Camera controls for Cesium viewer

import {
  Cartesian3,
  Math as CesiumMath,
  Matrix4,
  HeadingPitchRange,
} from "cesium";
import { DEFAULTS } from './config.js';

let orbitHandler;
let isOrbiting = false;
let orbitStartTime = null;
let cesiumManEntity = null;

// Set camera to Stokes Building
export function setStokesCamera(viewer) {
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      DEFAULTS.STOKES_BUILDING.position[0],
      DEFAULTS.STOKES_BUILDING.position[1],
      DEFAULTS.CAMERA_HEIGHT
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0),
    },
    duration: 3,
  });
}

// Set camera to DCU overview
export function setDCUCamera(viewer) {
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      DEFAULTS.DCU_CENTER[0],
      DEFAULTS.DCU_CENTER[1],
      DEFAULTS.CAMERA_HEIGHT
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0),
    },
    duration: 3,
  });
}

// Zoom to specific building
export function zoomToBuilding(viewer, building) {
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      building.position[0],
      building.position[1],
      DEFAULTS.BUILDING_ZOOM_HEIGHT
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0),
      roll: 0.0
    },
    duration: 2.0
  });

  console.log(`🎯 Zoomed to Building ${building.id}: ${building.name}`);
}

// Start building orbit sequence
export function startBuildingOrbitSequence(viewer, building) {
  console.log(`🎯 Zooming VERY CLOSE to Building ${building.id} coordinates`);

  viewer.scene.screenSpaceCameraController.enableInputs = false;

  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      building.position[0],
      building.position[1],
      DEFAULTS.BUILDING_ZOOM_HEIGHT
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0),
      roll: 0.0
    },
    duration: 2.0,
    complete: function() {
      viewer.scene.screenSpaceCameraController.enableInputs = true;
      console.log(`✅ Zoomed to Building ${building.id} - Camera controls re-enabled`);
    }
  });
}

// Toggle DCU campus orbit
export function toggleDCUOrbit(viewer, updateInstructions) {
  const dcuCenterPosition = Cartesian3.fromDegrees(
    DEFAULTS.DCU_CENTER[0],
    DEFAULTS.DCU_CENTER[1],
    50
  );

  if (!isOrbiting) {
    isOrbiting = true;
    orbitStartTime = performance.now();
    viewer.camera.lookAtTransform(Matrix4.IDENTITY);

    orbitHandler = function(scene, time) {
      if (isOrbiting && orbitStartTime !== null) {
        const currentTime = performance.now();
        const elapsedSeconds = (currentTime - orbitStartTime) / 1000.0;
        const pitch = CesiumMath.toRadians(-25);
        const range = DEFAULTS.ORBIT_HEIGHT;
        const angularVelocity = 0.4;
        const heading = elapsedSeconds * angularVelocity;

        viewer.camera.lookAt(dcuCenterPosition, new HeadingPitchRange(heading, pitch, range));
      }
    };

    viewer.scene.preRender.addEventListener(orbitHandler);
    updateInstructions();
  } else {
    isOrbiting = false;
    orbitStartTime = null;

    if (orbitHandler) {
      viewer.scene.preRender.removeEventListener(orbitHandler);
      orbitHandler = undefined;
    }

    viewer.camera.lookAtTransform(Matrix4.IDENTITY);
    setTimeout(() => setStokesCamera(viewer), 100);
    updateInstructions();
  }
}

// Simplified camera controls - Third-person follow mode only
export function toggleFirstPersonMode(viewer) {
  if (!cesiumManEntity) {
    console.log("❌ No Cesium Man entity found");
    showFirstPersonFeedback(false, "No walking person available - create a route first!");
    return false;
  }

  // Reset camera transform
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);

  // Return to following the Cesium Man from a distance (third-person view)
  if (cesiumManEntity) {
    viewer.trackedEntity = cesiumManEntity;

    // Set a nice follow distance and angle
    setTimeout(() => {
      viewer.trackedEntity = cesiumManEntity;
      if (cesiumManEntity.position) {
        const position = cesiumManEntity.position.getValue(viewer.clock.currentTime);
        if (position) {
          viewer.camera.lookAt(position, new HeadingPitchRange(0, CesiumMath.toRadians(-90), 170));
        }
      }
    }, 100);
  }

  showFirstPersonFeedback(true, "Third-Person Follow Mode ON");
  console.log("👁️ Third-person follow mode enabled");

  return true;
}

// Set the Cesium Man entity reference for camera modes
export function setCesiumManEntity(entity) {
  cesiumManEntity = entity;
  console.log("🚶‍♂️ Cesium Man entity set for camera");
}

// Clear Cesium Man entity reference and stop tracking
export function clearCesiumManEntity(viewer) {
  if (viewer && viewer.trackedEntity === cesiumManEntity) {
    viewer.trackedEntity = undefined; // Stop tracking
  }
  cesiumManEntity = null;
  console.log("🚶‍♂️ Cesium Man entity cleared from camera system");
}

// Visual feedback for first-person mode toggle
function showFirstPersonFeedback(isActive, message) {
  // Remove existing feedback
  const existingFeedback = document.getElementById('first-person-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }

  // Create feedback element with styling
  const feedback = document.createElement('div');
  feedback.id = 'first-person-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '50px';
  feedback.style.right = '20px';
  feedback.style.background = isActive ?
    'linear-gradient(135deg, rgba(255, 165, 0, 0.95), rgba(255, 140, 0, 0.95))' :
    'linear-gradient(135deg, rgba(108, 117, 125, 0.95), rgba(90, 98, 104, 0.95))';
  feedback.style.color = 'white';
  feedback.style.padding = '15px 20px';
  feedback.style.borderRadius = '10px';
  feedback.style.fontSize = '14px';
  feedback.style.fontWeight = 'bold';
  feedback.style.zIndex = '10000';
  feedback.style.transition = 'all 0.3s ease';
  feedback.style.transform = 'translateX(100%)';
  feedback.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
  feedback.style.border = `2px solid ${isActive ? '#ff8c00' : '#6c757d'}`;
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <span style="font-size: 18px;">${isActive ? '👁️' : '👀'}</span>
      <div>
        <div style="font-size: 14px; margin-bottom: 2px;">${message}</div>
        <div style="font-size: 11px; opacity: 0.8;">
          ${isActive ? 'Following the walking entity' : 'Press H to follow'}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(feedback);

  // Animate in
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 4000);
}

// Get current orbit state
export function getOrbitState() {
  return isOrbiting;
}

// Clean up camera event listeners
export function cleanup(viewer) {
  if (isOrbiting) {
    toggleDCUOrbit(viewer, () => {});
  }
}