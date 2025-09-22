// buildingManager.js - Building Icon Management

import {
  Cartesian3,
  HeightReference,
  VerticalOrigin,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  defined,
  Cartographic,
  Math as CesiumMath
} from "cesium";
import { createBuildingIcon } from './utils.js';
import { dcuBuildings, DEFAULTS } from './config.js';
import { startBuildingOrbitSequence } from './camera.js';

// Building state
let buildingEntities = [];
let selectedBuildingIndex = -1;
let isEditingBuildings = false;
let editingHandler = null;
let isDragging = false;
let draggedBuildingIndex = -1;
let currentPosition = DEFAULTS.CURRENT_POSITION;

// Create building location icons
export function createBuildingIcons(viewer) {
  buildingEntities.forEach(entity => viewer.entities.remove(entity));
  buildingEntities = [];

  dcuBuildings.forEach((building, index) => {
    const isSelected = selectedBuildingIndex === index;
    const isCurrentPosition = building.id === currentPosition;
    
    const entity = viewer.entities.add({
      name: building.name,
      position: Cartesian3.fromDegrees(building.position[0], building.position[1], 20),
      billboard: {
        image: createBuildingIcon(building.id, building.color, isSelected, isCurrentPosition),
        width: isSelected ? 60 : 50,
        height: isSelected ? 60 : 50,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
    });
    
    entity.buildingIndex = index;
    buildingEntities.push(entity);
  });
  
  console.log(`📍 Created ${buildingEntities.length} building location icons with route finder`);
}

// Setup building click handler - FIXED with zoom functionality
export function setupBuildingClickHandler(viewer, showBuildingInfo, hideBuildingInfo, updateInstructions) {
  const clickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  clickHandler.setInputAction(function(event) {
    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.buildingIndex)) {
      const clickedIndex = pickedObject.id.buildingIndex;
      const building = dcuBuildings[clickedIndex];
      
      if (isEditingBuildings) {
        selectedBuildingIndex = clickedIndex;
        draggedBuildingIndex = selectedBuildingIndex;
        isDragging = true;
        viewer.scene.screenSpaceCameraController.enableInputs = false;
        createBuildingIcons(viewer);
      } else {
        selectedBuildingIndex = clickedIndex;
        showBuildingInfo(building);
        createBuildingIcons(viewer);
        
        // FIXED: Add zoom functionality when clicking buildings
        startBuildingOrbitSequence(viewer, building);
      }
      
      console.log(`🏢 Building ${building.id}: "${building.name}"`);
      console.log(`📍 Position: [${building.position[0].toFixed(6)}, ${building.position[1].toFixed(6)}]`);
      
      updateInstructions();
      
    } else if (!isEditingBuildings) {
        selectedBuildingIndex = -1;
        hideBuildingInfo();
        createBuildingIcons(viewer);
        updateInstructions();
      }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return clickHandler;
}

// Toggle building editing mode
export function toggleBuildingEditing(viewer, updateInstructions) {
  isEditingBuildings = !isEditingBuildings;
  
  if (isEditingBuildings) {
    console.log("📍 Building icon editing mode ON");
    console.log("🎯 Drag icons to reposition them");
    enableBuildingEditing(viewer);
  } else {
    console.log("✅ Building icon editing mode OFF");
    console.log("👆 Click any building icon to show/hide its name");
    disableBuildingEditing(viewer);
    selectedBuildingIndex = -1;
  }
  
  createBuildingIcons(viewer);
  updateInstructions();
}

// Enable building editing
function enableBuildingEditing(viewer) {
  editingHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  editingHandler.setInputAction(function(event) {
    if (isDragging && draggedBuildingIndex >= 0) {
      const pickedPosition = viewer.camera.pickEllipsoid(event.endPosition, viewer.scene.globe.ellipsoid);
      if (pickedPosition) {
        const cartographic = Cartographic.fromCartesian(pickedPosition);
        const longitude = CesiumMath.toDegrees(cartographic.longitude);
        const latitude = CesiumMath.toDegrees(cartographic.latitude);
        
        dcuBuildings[draggedBuildingIndex].position = [longitude, latitude];
        const entity = buildingEntities[draggedBuildingIndex];
        entity.position = Cartesian3.fromDegrees(longitude, latitude, 20);
      }
    }
  }, ScreenSpaceEventType.MOUSE_MOVE);
  
  editingHandler.setInputAction(function(event) {
    if (isDragging && draggedBuildingIndex >= 0) {
      isDragging = false;
      const building = dcuBuildings[draggedBuildingIndex];
      
      console.log(`📍 Building ${building.id} moved to new position:`);
      console.log(`Position: [${building.position[0].toFixed(6)}, ${building.position[1].toFixed(6)}]`);
      
      draggedBuildingIndex = -1;
      viewer.scene.screenSpaceCameraController.enableInputs = true;
    }
  }, ScreenSpaceEventType.LEFT_UP);
}

// Disable building editing
function disableBuildingEditing(viewer) {
  if (editingHandler) {
    editingHandler.destroy();
    editingHandler = null;
  }
  selectedBuildingIndex = -1;
  isDragging = false;
  draggedBuildingIndex = -1;
  viewer.scene.screenSpaceCameraController.enableInputs = true;
}

// Edit building name
export function editBuildingName(index, updateCallback) {
  const building = dcuBuildings[index];
  const newName = prompt(`Edit building name:\n\nCurrent: ${building.name}\n\nEnter new name:`, building.name);
  
  if (newName && newName.trim() !== "") {
    const oldName = building.name;
    building.name = newName.trim();
    updateCallback();
    
    console.log(`✏️ Building ${building.id} name changed:`);
    console.log(`Old: "${oldName}"`);
    console.log(`New: "${building.name}"`);
  }
}

// Getters for state
export function getSelectedBuildingIndex() {
  return selectedBuildingIndex;
}

export function getIsEditingBuildings() {
  return isEditingBuildings;
}

export function getCurrentPosition() {
  return currentPosition;
}

export function setCurrentPosition(position) {
  currentPosition = position;
}