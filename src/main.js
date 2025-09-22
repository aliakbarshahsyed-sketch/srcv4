// main.js - Complete DCU Campus Application with History Hound replacing First Person

import {
  Cartesian3,
  Cartesian2,
  Math as CesiumMath,
  Terrain,
  Viewer,
  Cesium3DTileset,
  ImageryLayer,
  IonWorldImageryStyle,
  JulianDate,
  HeadingPitchRange,
  VerticalOrigin,
  HorizontalOrigin,
  HeightReference,
  NearFarScalar,
  LabelStyle,
  Color,
  Ion,
  Cesium3DTileStyle,
  createOsmBuildingsAsync,
} from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import "./style.css";

// Import all modules including History Hound (REPLACING first person)
import { CONFIG, dcuBuildings, DEFAULTS } from './config.js';
import { setStokesCamera, toggleDCUOrbit, toggleFirstPersonMode } from './camera.js';
import { createBoundaryVisualization } from './boundary.js';
import { 
  createBuildingIcons, 
  setupBuildingClickHandler,
  getSelectedBuildingIndex,
  getIsEditingBuildings,
  getCurrentPosition as getBuildingCurrentPosition,
  toggleBuildingEditing
} from './buildingManager.js';
import {
  createBusStopIcons,
  setupBusStopClickHandler,
  showBusStopSchedule,
  hideBusStopSchedule,
  getIsBusStopsVisible,
  toggleBusStopsVisibility
} from './busStopManager.js';
import {
  createCarParkIcons,
  setupCarParkClickHandler,
  showCarParkInfo,
  hideCarParkInfo,
  getIsCarParksVisible,
  toggleCarParksVisibility
} from './carParkManager.js';
// Import restaurant functionality
import {
  createRestaurantIcon,
  setupRestaurantClickHandler,
  showRestaurantInfo,
  hideRestaurantInfo,
  createRestaurantButton,
  openTodaysMenu,
  getRestaurantDirections,
  getIsRestaurantHighlighted
} from './restaurantManager.js';
// Import campus overview functionality
import {
  createCampusOverview,
  stopCampusOverview,
  getIsOverviewActive
} from './campusOverview.js';
// Import History Hound functionality (REPLACING first person)
import {
  createHistoryHoundTour,
  stopHistoryHoundTour,
  pauseHistorySequence,
  resumeHistorySequence,
  getIsHistoryTourActive
} from './historyHound.js';
import { 
  createRoomFinderUI, 
  createRoomFinderToggle, 
  toggleRoomFinder, 
  findRoom 
} from './roomFinder.js';
import { 
  createBuildingFinderUI, 
  createBuildingFinderToggle, 
  toggleBuildingFinder, 
  getWalkingDirections, 
  clearRoute, 
  setDestinationAndPlan,
  makeAnimationFunctionsGlobal
} from './routePlanner.js';
import { 
  createSearchBar, 
  createSearchToggleButton, 
  toggleSearchBar, 
  selectBuildingFromSearchInternal 
} from './search.js';
import { 
  showBuildingInfo, 
  hideBuildingInfo, 
  updateInstructions 
} from './ui.js';
import { 
  applyBuildingVisibilityState,
  getBuildingIconsVisible
} from './buildingVisibilityToggle.js';
import { createBottomIconBar } from './iconBar.js';
import { startBuildingOrbitSequence } from './camera.js';

// Set Cesium ion access token
Ion.defaultAccessToken = CONFIG.CESIUM_TOKEN;

// Initialize the Cesium Viewer
const viewer = new Viewer("cesiumContainer", {
  terrain: Terrain.fromWorldTerrain(),
  infoBox: false,
  selectionIndicator: false,
  shadows: true,
});

// Make viewer globally accessible
window.viewer = viewer;

// Add basic imagery
viewer.imageryLayers.add(ImageryLayer.fromWorldImagery({
  style: IonWorldImageryStyle.AERIAL_WITH_LABELS,
}));

// DCU Main Restaurant data
const dcuMainRestaurant = {
  id: 29,
  name: "Príomhbhialann - Main Restaurant",
  position: [-6.260919, 53.385842],
  color: "#FF6B35",
  type: "Main Campus Restaurant",
  features: [
    "Hot meals & snacks",
    "Vegetarian & vegan options", 
    "Student-friendly prices",
    "Daily fresh menu",
    "Breakfast, lunch & dinner",
    "Grab & go options"
  ],
  openingHours: {
    monday: "7:30 AM - 7:00 PM",
    tuesday: "7:30 AM - 7:00 PM", 
    wednesday: "7:30 AM - 7:00 PM",
    thursday: "7:30 AM - 7:00 PM",
    friday: "7:30 AM - 7:00 PM",
    saturday: "10:00 AM - 4:00 PM",
    sunday: "12:00 PM - 6:00 PM"
  },
  menuUrl: "https://linktr.ee/DCU_Canteen?lt_utm_source=lt_share_link#330407057"
};

// Load DCU assets function
function loadDCUAssets() {
  console.log("Starting DCU asset loading...");
  
  // Load DCU GLA
  Cesium3DTileset.fromIonAssetId(3472987).then(tileset => {
    viewer.scene.primitives.add(tileset);
    console.log("DCU GLA loaded successfully!");
    viewer.zoomTo(tileset);
  }).catch(error => {
    console.error("DCU GLA failed:", error);
  });

  Cesium3DTileset.fromIonAssetId(2275207).then(tileset => {
    viewer.scene.primitives.add(tileset);
    console.log("Map loaded successfully!");
  }).catch(error => {
    console.error("Map failed:", error);
  });
  
  // Load Polaris
  Cesium3DTileset.fromIonAssetId(3469813).then(tileset => {
    viewer.scene.primitives.add(tileset);
    console.log("Polaris loaded successfully!");
  }).catch(error => {
    console.error("Polaris failed:", error);
  });
}

// Load DCU assets after a short delay to ensure viewer is ready
setTimeout(() => {
  loadDCUAssets();
}, 1000);

// Set up scene
viewer.scene.globe.enableLighting = true;
viewer.shadowMap.enabled = true;
viewer.shadowMap.softShadows = true;
viewer.shadowMap.size = 2048;
viewer.scene.skyAtmosphere.show = true;
viewer.scene.light.intensity = 1.5;

const customTime = JulianDate.fromDate(new Date(Date.UTC(2025, 6, 1, 12, 0, 0)));
viewer.clock.currentTime = customTime;

// Set initial camera
setStokesCamera(viewer);

// Create campus boundary
const boundaryEntity = createBoundaryVisualization(viewer);

// Create all icons (restaurant icon will only appear when clicked)
createBuildingIcons(viewer);
createBusStopIcons(viewer);
createCarParkIcons(viewer);

// Apply initial building visibility state
applyBuildingVisibilityState();

// Setup click handlers including restaurant
setupBuildingClickHandler(viewer, showBuildingInfo, hideBuildingInfo, () => {
  updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
});

setupBusStopClickHandler(viewer, showBusStopSchedule, () => {
  updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
});

setupCarParkClickHandler(viewer, showCarParkInfo, () => {
  updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
});

// Setup restaurant click handler
setupRestaurantClickHandler(viewer, showRestaurantInfo, () => {
  updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
});

// Initialize UI components
createBuildingFinderUI();
createBuildingFinderToggle();
createRoomFinderUI();
createRoomFinderToggle();
createSearchBar();
createSearchToggleButton();

// Hide toggle buttons
hideToggleButtons();

// Restaurant activation function for icon bar
function showRestaurantFromIconBar() {
  console.log("🍽️ Restaurant activated from icon bar!");
  
  const viewer = window.viewer;
  if (!viewer) {
    console.error('Viewer not found');
    return;
  }
  
  // Create restaurant icon (this will make it visible)
  createRestaurantIcon(viewer);
  
  // Show restaurant info
  showRestaurantInfo(dcuMainRestaurant);
  
  // Zoom to restaurant
  startBuildingOrbitSequence(viewer, dcuMainRestaurant);
  
  // Show activation feedback
  showRestaurantActionFeedback();
  
  console.log(`🍽️ Restaurant shown and highlighted from icon bar`);
}

// Show restaurant activation feedback
function showRestaurantActionFeedback() {
  const existingFeedback = document.getElementById('restaurant-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'restaurant-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 60px;
    right: 20px;
    background: #FF6B35;
    color: white;
    padding: 12px 18px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: bold;
    z-index: 100000;
    transition: all 0.3s ease;
    transform: translateX(100%);
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
    border: 2px solid rgba(255,255,255,0.3);
  `;
  feedback.textContent = '🍽️ Restaurant highlighted on map!';
  
  document.body.appendChild(feedback);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 3000);
}

// Campus boundary toggle function 
let boundaryVisible = true;
function toggleCampusBoundary() {
  // Find the boundary entity
  let foundBoundaryEntity = null;
  if (window.viewer && window.viewer.entities) {
    window.viewer.entities.values.forEach(entity => {
      if (entity.id === "campus-boundary" || entity.name === "DCU Campus Boundary") {
        foundBoundaryEntity = entity;
      }
    });
  }
  
  if (foundBoundaryEntity) {
    boundaryVisible = !boundaryVisible;
    foundBoundaryEntity.show = boundaryVisible;
    
    console.log(boundaryVisible ? "🟢 Campus boundary shown" : "🔴 Campus boundary hidden");
    showBoundaryToggleFeedback(boundaryVisible);
  } else {
    console.error("❌ Boundary entity not found");
    showBoundaryToggleFeedback(false, "Boundary not available");
  }
}

// Boundary feedback function
function showBoundaryToggleFeedback(isVisible, errorMessage = null) {
  const existingFeedback = document.getElementById('boundary-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'boundary-toggle-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '20px';
  feedback.style.right = '20px';
  feedback.style.background = isVisible ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)';
  feedback.style.color = 'white';
  feedback.style.padding = '10px 15px';
  feedback.style.borderRadius = '8px';
  feedback.style.fontSize = '14px';
  feedback.style.fontWeight = 'bold';
  feedback.style.zIndex = '10000';
  feedback.style.transition = 'all 0.3s ease';
  feedback.style.transform = 'translateX(100%)';
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span>${isVisible ? '🟢' : '🔴'}</span>
      <span>${errorMessage || `Campus Boundary ${isVisible ? 'Shown' : 'Hidden'}`}</span>
    </div>
  `;
  
  document.body.appendChild(feedback);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);
  
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 2000);
}

// REMOVED: First-person activation function - REPLACED with History Hound

// Hide toggle buttons
function hideToggleButtons() {
  console.log("Hiding toggle buttons...");
  
  const buildingFinderToggle = document.getElementById('building-finder-toggle');
  if (buildingFinderToggle) {
    buildingFinderToggle.style.display = 'none';
  }
  
  const roomFinderToggle = document.getElementById('room-finder-toggle');
  if (roomFinderToggle) {
    roomFinderToggle.style.display = 'none';
  }
  
  const searchToggle = document.getElementById('search-toggle-btn');
  if (searchToggle) {
    searchToggle.style.display = 'none';
  }
}

// Refresh all icons - restaurant managed separately
function refreshAllIcons() {
  createBuildingIcons(viewer);
  createBusStopIcons(viewer);
  createCarParkIcons(viewer);
  
  // Apply building visibility state after creating icons
  applyBuildingVisibilityState();
}

// Make ALL functions globally available BEFORE creating the icon bar
console.log("Making functions globally available...");

// Basic functions
window.toggleBuildingFinder = toggleBuildingFinder;
window.getWalkingDirections = () => getWalkingDirections(viewer);
window.clearRoute = () => clearRoute(viewer);
window.setDestinationAndPlan = setDestinationAndPlan;
window.toggleRoomFinder = toggleRoomFinder;
window.findRoom = () => findRoom(viewer, showBuildingInfo);
window.toggleSearchBar = toggleSearchBar;
window.selectBuildingFromSearch = (buildingId) => {
  selectBuildingFromSearchInternal(buildingId);
};
window.showBuildingInfo = showBuildingInfo;
window.createBuildingIcons = () => createBuildingIcons(viewer);
window.hideBuildingInfo = hideBuildingInfo;
window.hideBusStopSchedule = hideBusStopSchedule;
window.hideCarParkInfo = hideCarParkInfo;

// Restaurant functions
window.showRestaurantInfo = showRestaurantInfo;
window.hideRestaurantInfo = hideRestaurantInfo;
window.openTodaysMenu = openTodaysMenu;
window.getRestaurantDirections = getRestaurantDirections;
window.showRestaurantFromIconBar = showRestaurantFromIconBar;

// Campus overview functions
window.createCampusOverview = () => createCampusOverview(viewer);
window.stopCampusOverview = () => stopCampusOverview(viewer);
window.getIsOverviewActive = getIsOverviewActive;

// History Hound functions - REPLACING first person functionality
window.createHistoryHoundTour = (viewer) => createHistoryHoundTour(viewer);
window.stopHistoryHoundTour = (viewer) => stopHistoryHoundTour(viewer);
window.pauseHistorySequence = pauseHistorySequence;
window.resumeHistorySequence = resumeHistorySequence;
window.getIsHistoryTourActive = getIsHistoryTourActive;

// Boundary function
window.toggleCampusBoundary = toggleCampusBoundary;

// Camera and UI functions for iconBar
window.setStokesCamera = (viewer) => {
  setStokesCamera(viewer);
  updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
};
window.toggleDCUOrbit = (viewer) => {
  toggleDCUOrbit(viewer, () => {
    updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
  });
};
window.toggleBusStopsVisibility = (viewer) => {
  toggleBusStopsVisibility(viewer, () => {
    updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
    refreshAllIcons();
  });
};
window.toggleCarParksVisibility = (viewer) => {
  toggleCarParksVisibility(viewer, () => {
    updateInstructions(getIsEditingBuildings(), false, getSelectedBuildingIndex());
    refreshAllIcons();
  });
};
window.updateInstructions = updateInstructions;
window.getIsEditingBuildings = getIsEditingBuildings;
window.getSelectedBuildingIndex = getSelectedBuildingIndex;

// REMOVED: First person mode function - REPLACED with History Hound

console.log("All functions made globally available with History Hound replacing First Person");

makeAnimationFunctionsGlobal(viewer);

// Create modern circular icon bar - MOVED TO AFTER GLOBAL FUNCTIONS
// This ensures all functions are available when the icon bar is created
setTimeout(() => {
  createBottomIconBar();
}, 100);

// Add welcome message with DCU asset info
viewer.entities.add({
  id: "welcome-message",
  name: "Welcome to DCU",
  position: Cartesian3.fromDegrees(DEFAULTS.DCU_CENTER[0], DEFAULTS.DCU_CENTER[1], 250),
  label: {
    text: "",
    font: "14pt Arial Bold",
    heightReference: HeightReference.CLAMP_TO_GROUND,
    horizontalOrigin: HorizontalOrigin.CENTER,
    verticalOrigin: VerticalOrigin.CENTER,
    fillColor: Color.WHITE,
    outlineColor: Color.fromCssColorString("#1f4e79"),
    outlineWidth: 2,
    style: LabelStyle.FILL_AND_OUTLINE,
    pixelOffset: new Cartesian2(0, 0),
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
    scaleByDistance: new NearFarScalar(1000, 1.0, 5000, 0.5),
  },
});

// Console logging with updated features
console.log("DCU Building Finder initialized with History Hound replacing First Person!");
console.log("Features: Route Planner, Room Finder, Search, Campus Overview, Bus Stops, Car Parks, Orbit, History Hound, Boundary, Restaurant, Reset");
console.log("Loaded DCU Assets:");
console.log("   DCU GLA Building (Asset ID: 3472987)");
console.log("   Polaris Building (Asset ID: 3469813)");

setTimeout(() => {
  if (window.viewer && window.viewer.cesiumWidget) {
    window.viewer.cesiumWidget.canvas.focus();
  }
  console.log("All systems loaded with DCU assets!");
  console.log("Modern Circular Icon Bar Features:");
  console.log("   Route Planner (icon bar only)");
  console.log("   Room Finder (icon bar only)");
  console.log("   Search (icon bar only)");
  console.log("   Campus Overview (icon bar only)");
  console.log("   Bus Stops (icon bar only)");
  console.log("   Car Parks (icon bar only)");
  console.log("   Orbit (icon bar only)");
  console.log("   History Hound (icon bar only) - REPLACES First Person!");
  console.log("   Boundary (icon bar only)");
  console.log("   Restaurant (icon bar only)");
  console.log("   Reset (icon bar only)");
  
  console.log("📚 History Hound: Discover DCU's historical buildings from 1838 to 2006!");
  console.log("DCU 3D Buildings should be loading...");
}, 1000);