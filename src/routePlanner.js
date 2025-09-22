// routePlanner.js - Route Planning and Directions with Enhanced Cesium Man and First-Person Camera

import {
  Cartesian3,
  Cartesian2,
  Color,
  HeightReference,
  VerticalOrigin,
  LabelStyle,
  Cartographic,
  Math as CesiumMath,
  SampledPositionProperty,
  JulianDate,
  VelocityOrientationProperty,
  ClockRange,
  ClockStep,
  CallbackProperty,
  Matrix3,
  Transforms,
  HeadingPitchRange
} from "cesium";

import { CONFIG, dcuBuildings, DEFAULTS } from './config.js';
import { 
  decodePolyline, 
  calculateDistance, 
  createRouteMarker, 
  showNotification 
} from './utils.js';
import { setCesiumManEntity, clearCesiumManEntity, toggleFirstPersonMode } from './camera.js';

// OpenRouteService API key
const ORS_API_KEY = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjJiNTQ2NTNkZWNmNTQyMjY4ZTA4OTA1NzhiYmQ4MTcwIiwiaCI6Im11cm11cjY0In0=";

// Route planning state
const currentRoute = null;
let currentRouteEntity = null;
let cesiumManEntity = null;
let isRoutePlannerVisible = false;
let currentPosition = DEFAULTS.CURRENT_POSITION;
let isWalkingAnimation = false;
let cameraMode = 'follow'; // 'follow', 'firstPerson'
let cameraUpdateListener = null;

// First-person feedback function
function showFirstPersonFeedback(isActive, message) {
  const existingFeedback = document.getElementById('first-person-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'first-person-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '80px';
  feedback.style.right = '20px';
  feedback.style.background = isActive ? 
    'linear-gradient(135deg, rgba(255, 165, 0, 0.95), rgba(255, 140, 0, 0.95))' : 
    'linear-gradient(135deg, rgba(220, 53, 69, 0.95), rgba(108, 117, 125, 0.95))';
  feedback.style.color = 'white';
  feedback.style.padding = '15px 20px';
  feedback.style.borderRadius = '10px';
  feedback.style.fontSize = '14px';
  feedback.style.fontWeight = 'bold';
  feedback.style.zIndex = '10000';
  feedback.style.transition = 'all 0.3s ease';
  feedback.style.transform = 'translateX(100%)';
  feedback.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
  feedback.style.border = `2px solid ${isActive ? '#ff8c00' : '#dc3545'}`;
  feedback.style.maxWidth = '300px';
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <span style="font-size: 18px;">${isActive ? '👁️' : '❌'}</span>
      <div>
        <div style="font-size: 14px; margin-bottom: 4px;">${message}</div>
        <div style="font-size: 11px; opacity: 0.9;">
          ${isActive ? 'Camera locked to walker • ESC to exit' : 'Create route → Walk → Press H'}
        </div>
      </div>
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
  }, isActive ? 5000 : 4000);
}

// Create Building Finder UI with transparent glassmorphism style
export function createBuildingFinderUI() {
  const finderContainer = document.createElement('div');
  finderContainer.id = 'building-finder-container';
  finderContainer.style.cssText = `
    position: fixed;
    top: 20px;
    left: 20px;
    width: 380px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 16px;
    padding: 20px;
    z-index: 99999;
    font-family: 'Arial', sans-serif;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    color: white;
    display: none;
  `;
  
  finderContainer.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">🗺️ Building Finder</h3>
      <button onclick="toggleBuildingFinder()" style="
        background: rgba(255,255,255,0.2);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
        transition: all 0.3s ease;
      " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">×</button>
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 8px; font-weight: bold; font-size: 14px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">📍 Your Current Location:</label>
      <div style="
        background: rgba(255,255,255,0.1); 
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.2);
        padding: 12px; 
        border-radius: 10px; 
        display: flex; 
        align-items: center;
      ">
        <div style="
          width: 25px;
          height: 25px;
          background: rgba(39, 174, 96, 0.8);
          backdrop-filter: blur(10px);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          margin-right: 10px;
          font-size: 12px;
          border: 1px solid rgba(255,255,255,0.3);
        ">📍</div>
        <span id="current-location-text" style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${getCurrentLocationText()}</span>
      </div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <label for="destination-select" style="display: block; margin-bottom: 8px; font-weight: bold; font-size: 14px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🎯 Where do you want to go?</label>
      <select id="destination-select" style="
        width: 100%;
        padding: 12px;
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 10px;
        font-size: 14px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #333;
        cursor: pointer;
        transition: all 0.3s ease;
      " onfocus="this.style.background='rgba(255,255,255,0.95)'" onblur="this.style.background='rgba(255,255,255,0.9)'">
        <option value="">Select a destination...</option>
        ${dcuBuildings.filter(b => b.id !== currentPosition).map(building => 
          `<option value="${building.id}">Building ${building.id} - ${building.name.split(' - ')[0]}</option>`
        ).join('')}
      </select>
    </div>
    
    <div style="margin-bottom: 15px;">
      <button id="get-directions-btn" onclick="getWalkingDirections()" style="
        width: 100%;
        padding: 14px;
        background: rgba(39, 174, 96, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 12px;
        color: white;
        font-weight: bold;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(39, 174, 96, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " onmouseover="this.style.transform='translateY(-2px)'; this.style.background='rgba(39, 174, 96, 0.9)'" onmouseout="this.style.transform='translateY(0px)'; this.style.background='rgba(39, 174, 96, 0.8)'">
        🚶‍♂️ Get Walking Directions
      </button>
    </div>
    
    <div id="route-info" style="
      background: rgba(255,255,255,0.1);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 14px;
      border-radius: 12px;
      display: none;
      margin-bottom: 10px;
    ">
      <div id="route-details"></div>
    </div>
    
    <div style="text-align: center; display: flex; flex-wrap: wrap; gap: 8px;">
      <button onclick="clearRoute()" style="
        background: rgba(231, 76, 60, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        display: none;
        flex: 1;
        min-width: 80px;
        transition: all 0.3s ease;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " id="clear-route-btn" onmouseover="this.style.background='rgba(231, 76, 60, 0.9)'" onmouseout="this.style.background='rgba(231, 76, 60, 0.8)'">🗑️ Clear</button>
      
      <button onclick="startWalkingAnimation()" style="
        background: rgba(52, 152, 219, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        display: none;
        flex: 1;
        min-width: 80px;
        transition: all 0.3s ease;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " id="walk-animation-btn" onmouseover="this.style.background='rgba(52, 152, 219, 0.9)'" onmouseout="this.style.background='rgba(52, 152, 219, 0.8)'">🚶‍♂️ Walk</button>
    </div>
    
    <div style="text-align: center; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
      <button onclick="stopWalkingAnimation()" style="
        background: rgba(155, 89, 182, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        display: none;
        flex: 1;
        min-width: 80px;
        transition: all 0.3s ease;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " id="stop-walk-btn" onmouseover="this.style.background='rgba(155, 89, 182, 0.9)'" onmouseout="this.style.background='rgba(155, 89, 182, 0.8)'">⏹️ Stop</button>
      
      <button onclick="toggleCameraMode()" style="
        background: rgba(255, 165, 0, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 12px;
        display: none;
        flex: 1;
        min-width: 100px;
        transition: all 0.3s ease;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " id="camera-mode-btn" onmouseover="this.style.background='rgba(255, 165, 0, 0.9)'" onmouseout="this.style.background='rgba(255, 165, 0, 0.8)'">👁️ First Person</button>
    </div>
  `;
  
  document.body.appendChild(finderContainer);
}

// Create Building Finder Toggle Button
export function createBuildingFinderToggle() {
  const toggleButton = document.createElement('button');
  toggleButton.id = 'building-finder-toggle';
  toggleButton.innerHTML = '🗺️';
  toggleButton.style.cssText = `
    position: fixed;
    top: 20px;
    left: 20px;
    width: 50px;
    height: 50px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    color: white;
    font-size: 20px;
    cursor: pointer;
    z-index: 99998;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    transition: all 0.3s ease;
    text-shadow: 0 2px 4px rgba(0,0,0,0.3);
  `;
  
  toggleButton.addEventListener('click', toggleBuildingFinder);
  toggleButton.addEventListener('mouseover', function() {
    this.style.transform = 'scale(1.1)';
    this.style.background = 'rgba(255, 255, 255, 0.25)';
    this.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.4)';
  });
  toggleButton.addEventListener('mouseout', function() {
    this.style.transform = 'scale(1)';
    this.style.background = 'rgba(255, 255, 255, 0.15)';
    this.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
  });
  
  document.body.appendChild(toggleButton);
}

// Toggle Building Finder visibility
export function toggleBuildingFinder() {
  const finderContainer = document.getElementById('building-finder-container');
  const toggleButton = document.getElementById('building-finder-toggle');
  
  isRoutePlannerVisible = !isRoutePlannerVisible;
  
  if (isRoutePlannerVisible) {
    finderContainer.style.display = 'block';
    toggleButton.style.display = 'none';
  } else {
    finderContainer.style.display = 'none';
    toggleButton.style.display = 'block';
  }
}

// Get current location text
function getCurrentLocationText() {
  const currentBuilding = dcuBuildings.find(b => b.id === currentPosition);
  return currentBuilding ? currentBuilding.name.split(' - ')[0] : 'Stokes Building [S]';
}

// OpenRouteService API Integration
export async function getWalkingDirections(viewer) {
  const destinationSelect = document.getElementById('destination-select');
  const destinationId = parseInt(destinationSelect.value);
  
  if (!destinationId) {
    alert('Please select a destination building!');
    return;
  }
  
  const startBuilding = dcuBuildings.find(b => b.id === currentPosition);
  const endBuilding = dcuBuildings.find(b => b.id === destinationId);
  
  if (!startBuilding || !endBuilding) {
    alert('Invalid building selection!');
    return;
  }
  
  showLoadingState(true);
  
  try {
    const startLon = startBuilding.position[0];
    const startLat = startBuilding.position[1];
    const endLon = endBuilding.position[0];
    const endLat = endBuilding.position[1];
    
    console.log(`🗺️ Planning route from: Building ${startBuilding.id} at [${startLon}, ${startLat}]`);
    console.log(`🗺️ To destination: Building ${endBuilding.id} at [${endLon}, ${endLat}]`);
    
    // OpenRouteService API URL for walking directions
    const url = `https://api.openrouteservice.org/v2/directions/foot-walking?api_key=${ORS_API_KEY}&start=${startLon},${startLat}&end=${endLon},${endLat}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const route = data.features[0];
      const coordinates = route.geometry.coordinates;
      const summary = route.properties.summary;
      
      // Create route positions for Cesium
      const positions = coordinates.map(coord => 
        Cartesian3.fromDegrees(coord[0], coord[1], 20) // Slightly elevated for better visibility
      );
      
      // Create route entity
      currentRouteEntity = viewer.entities.add({
        name: "Walking Route",
        polyline: {
          positions: positions,
          width: 10,
          material: Color.fromCssColorString('#FF6B6B'),
          clampToGround: true,
          outline: true,
          outlineColor: Color.WHITE,
          outlineWidth: 4
        }
      });
      
      // Add route markers
      addRouteMarkers(viewer, startBuilding, endBuilding);
      
      // Format distance and duration
      const distance = summary.distance; // in meters
      const duration = summary.duration; // in seconds
      const distanceText = distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`;
      const durationText = duration >= 3600 ? 
        `${Math.floor(duration / 3600)}h ${Math.round((duration % 3600) / 60)}min` : 
        `${Math.round(duration / 60)} min`;
      
      // Display route info
      displayRouteInfo({
        distance: { text: distanceText },
        duration: { text: durationText }
      });
      
      // Create enhanced Cesium Man for this route
      createCesiumMan(viewer, positions);
      
      viewer.zoomTo(currentRouteEntity);
      
      showNotification('Route found using OpenRouteService!', 'success');
      console.log(`🚶‍♂️ ORS walking route displayed with Enhanced Cesium Man: ${startBuilding.name} → ${endBuilding.name}`);
      
    } else {
      throw new Error('No route found in ORS response');
    }
    
  } catch (error) {
    console.error('Error getting directions from ORS:', error);
    showNotification('Using direct route - ORS API temporarily unavailable', 'info');
    createEnhancedDirectRoute(viewer, startBuilding, endBuilding);
  }
  
  showLoadingState(false);
}

// Create enhanced Cesium Man entity with better visibility and speed
function createCesiumMan(viewer, routePositions) {
  // Remove existing Cesium Man if present
  if (cesiumManEntity) {
    viewer.entities.remove(cesiumManEntity);
    cesiumManEntity = null;
    // Clear camera reference
    clearCesiumManEntity();
  }
  
  if (!routePositions || routePositions.length === 0) {
    console.log('No route positions available for Cesium Man');
    return;
  }
  
  // Create time-based position property for smooth animation
  const positionProperty = new SampledPositionProperty();
  
  // Calculate walking duration with FASTER speed (3.0 m/s instead of 1.4 m/s)
  const totalDistance = calculateRouteDistance(routePositions);
  const walkingSpeed = 3.0; // INCREASED from 1.4 to 3.0 m/s for faster walking
  const totalDuration = Math.max(totalDistance / walkingSpeed, 5); // Minimum 5 seconds
  
  const startTime = JulianDate.now();
  const endTime = JulianDate.addSeconds(startTime, totalDuration, new JulianDate());
  
  // Add more position samples for smoother movement
  const sampleCount = Math.max(routePositions.length * 2, 20); // More samples
  for (let i = 0; i < sampleCount; i++) {
    const fraction = i / (sampleCount - 1);
    const time = JulianDate.addSeconds(startTime, totalDuration * fraction, new JulianDate());
    
    // Interpolate position along route
    const positionIndex = fraction * (routePositions.length - 1);
    const lowerIndex = Math.floor(positionIndex);
    const upperIndex = Math.min(Math.ceil(positionIndex), routePositions.length - 1);
    const localFraction = positionIndex - lowerIndex;
    
    let position;
    if (lowerIndex === upperIndex) {
      position = routePositions[lowerIndex];
    } else {
      const lower = routePositions[lowerIndex];
      const upper = routePositions[upperIndex];
      position = Cartesian3.lerp(lower, upper, localFraction, new Cartesian3());
    }
    
    positionProperty.addSample(time, position);
  }
  
  // Use local Cesium Man model
  const localModelUri = "./src/Cesium_Man.glb";
  
  // Create Cesium Man entity with enhanced visibility
  cesiumManEntity = viewer.entities.add({
    name: "Walking Person",
    position: positionProperty,
    orientation: new VelocityOrientationProperty(positionProperty),
    model: {
      uri: localModelUri, // Use local model
      minimumPixelSize: 150, // INCREASED from 128 for better visibility
      maximumScale: 5.0,     // INCREASED from 2.0 for better visibility
      scale: 3.0,            // INCREASED from 1.5 for better visibility
      heightReference: HeightReference.CLAMP_TO_GROUND,
      silhouetteColor: Color.CYAN,  // Changed to cyan for better visibility
      silhouetteSize: 4.0,          // INCREASED outline size
      color: Color.WHITE.withAlpha(1.0), // Ensure full opacity
      colorBlendMode: 0, // No color blending
      shadows: 1 // Cast shadows
    },
    label: {
      text: "",
      font: "16pt Arial Bold", // INCREASED font size
      pixelOffset: new Cartesian2(0, -80), // Moved label higher
      fillColor: Color.YELLOW,  // Changed to yellow for better visibility
      outlineColor: Color.BLACK,
      outlineWidth: 3,          // INCREASED outline
      style: LabelStyle.FILL_AND_OUTLINE,
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY, // Always visible
      scale: 1.2 // INCREASED label scale
    },
    // Add a cylinder as a backup visual indicator
    cylinder: {
      length: 20.0,
      topRadius: 3.0,
      bottomRadius: 3.0,
      material: Color.CYAN.withAlpha(0.8),
      heightReference: HeightReference.CLAMP_TO_GROUND,
      show: new CallbackProperty(() => !cesiumManEntity?.model?.uri, false) // Show only if model fails
    }
  });
  
  // Set the entity reference for camera system
  setCesiumManEntity(cesiumManEntity);
  
  // Configure clock for animation with faster multiplier
  viewer.clock.startTime = startTime;
  viewer.clock.stopTime = endTime;
  viewer.clock.currentTime = startTime;
  viewer.clock.clockRange = ClockRange.LOOP_STOP;
  viewer.clock.clockStep = ClockStep.SYSTEM_CLOCK_MULTIPLIER;
  viewer.clock.multiplier = 2; // INCREASED speed multiplier
  viewer.clock.shouldAnimate = false; // Don't start automatically
  
  console.log(`🚶‍♂️ Enhanced Cesium Man created for ${totalDuration.toFixed(1)}s walk (${totalDistance.toFixed(0)}m at ${walkingSpeed} m/s)`);
  console.log(`📦 Using local Cesium Man model: ${localModelUri}`);
  console.log(`🚶‍♂️ Enhanced Cesium Man created and registered with camera system`);
  
  return cesiumManEntity;
}

// Calculate total distance of route
function calculateRouteDistance(positions) {
  let totalDistance = 0;
  for (let i = 0; i < positions.length - 1; i++) {
    const cart1 = Cartographic.fromCartesian(positions[i]);
    const cart2 = Cartographic.fromCartesian(positions[i + 1]);
    const distance = calculateDistance(
      CesiumMath.toDegrees(cart1.latitude), CesiumMath.toDegrees(cart1.longitude),
      CesiumMath.toDegrees(cart2.latitude), CesiumMath.toDegrees(cart2.longitude)
    );
    totalDistance += distance;
  }
  return totalDistance;
}

// Start walking animation with enhanced speed and automatic first-person mode
function startWalkingAnimation(viewer) {
  if (!cesiumManEntity) {
    showNotification('Please create a route first!', 'info');
    return;
  }

  viewer.clock.shouldAnimate = true;
  viewer.clock.multiplier = 3; // INCREASED speed multiplier for faster animation
  viewer.trackedEntity = cesiumManEntity;
  isWalkingAnimation = true;

  // Set third-person camera view initially
  if (cesiumManEntity.position) {
    const position = cesiumManEntity.position.getValue(viewer.clock.currentTime);
    if (position) {
      viewer.camera.lookAt(position, new HeadingPitchRange(0, CesiumMath.toRadians(-90), 170));
    }
  }

  // Update button visibility
  document.getElementById('walk-animation-btn').style.display = 'none';
  document.getElementById('stop-walk-btn').style.display = 'inline-block';

  // Automatically activate first-person mode after a short delay
  setTimeout(() => {
    console.log("Automatically activating first-person mode");
    
    if (!window.viewer || !window.viewer.entities) {
      console.log("No viewer or entities available");
      showFirstPersonFeedback(false, "Create a walking route first!");
      return;
    }
    
    let foundCesiumManEntity = null;
    window.viewer.entities.values.forEach(entity => {
      if (entity.name === "Walking Person") {
        foundCesiumManEntity = entity;
      }
    });
    
    if (!foundCesiumManEntity) {
      console.log("No walking person found");
      showFirstPersonFeedback(false, "Create a walking route and start animation first!");
      return;
    }
    
    // Try to activate first-person mode
    const success = toggleFirstPersonMode(viewer);
    
    if (success) {
      console.log("First-person mode activated automatically!");
      showFirstPersonFeedback(true, "First-Person Active! Press ESC to exit");
      showNotification('🚶‍♂️ Walking animation started in first-person view!', 'success');
    } else {
      console.log("Failed to activate first-person mode");
      showFirstPersonFeedback(false, "Failed to activate - ensure walking animation is running");
      showNotification('🚶‍♂️ Fast walking animation started! Press H for first-person view!', 'success');
    }
  }, 1000); // 1 second delay to ensure animation is properly started

  console.log('🚶‍♂️ Enhanced walking animation started with faster speed');
}

// Stop walking animation
function stopWalkingAnimation(viewer) {
  viewer.clock.shouldAnimate = false;
  viewer.trackedEntity = undefined;
  isWalkingAnimation = false;
  
  // Remove camera update listener if it exists
  if (cameraUpdateListener) {
    viewer.scene.preRender.removeEventListener(cameraUpdateListener);
    cameraUpdateListener = null;
  }
  
  // Reset clock to start
  if (cesiumManEntity) {
    viewer.clock.currentTime = viewer.clock.startTime;
  }
  
  // Update button visibility with improved display
  const walkBtn = document.getElementById('walk-animation-btn');
  const stopBtn = document.getElementById('stop-walk-btn');
  const cameraModeBtn = document.getElementById('camera-mode-btn');
  
  if (walkBtn) {
    walkBtn.style.display = 'block';
    walkBtn.style.visibility = 'visible';
    console.log('🔍 Walk button shown');
  }
  if (stopBtn) {
    stopBtn.style.display = 'none';
    console.log('🔍 Stop button hidden');
  }
  if (cameraModeBtn) {
    cameraModeBtn.style.display = 'none';
    console.log('🔍 Camera mode button hidden');
  }
  
  showNotification('⏹️ Walking animation stopped', 'info');
  console.log('⏹️ Walking animation stopped');
}

// Enhanced direct route for fallback
function createEnhancedDirectRoute(viewer, startBuilding, endBuilding) {
  clearRoute(viewer);
  
  const startPos = startBuilding.position;
  const endPos = endBuilding.position;
  const positions = [];
  
  positions.push(Cartesian3.fromDegrees(startPos[0], startPos[1], 2));
  
  const steps = 12; // More steps for smoother movement
  for (let i = 1; i < steps; i++) {
    const ratio = i / steps;
    const lng = startPos[0] + (endPos[0] - startPos[0]) * ratio;
    const lat = startPos[1] + (endPos[1] - startPos[1]) * ratio;
    
    const variation = 0.00003; // Reduced variation
    const lngVar = lng + (Math.random() - 0.5) * variation;
    const latVar = lat + (Math.random() - 0.5) * variation;
    
    positions.push(Cartesian3.fromDegrees(lngVar, latVar, 2));
  }
  
  positions.push(Cartesian3.fromDegrees(endPos[0], endPos[1], 2));
  
  currentRouteEntity = viewer.entities.add({
    name: "Enhanced Direct Route",
    polyline: {
      positions: positions,
      width: 10, // INCREASED width
      material: Color.fromCssColorString('#FFA726'),
      clampToGround: true,
      outline: true,
      outlineColor: Color.WHITE,
      outlineWidth: 4 // INCREASED outline
    }
  });
  
  addRouteMarkers(viewer, startBuilding, endBuilding);
  
  let totalDistance = 0;
  for (let i = 0; i < positions.length - 1; i++) {
    const cart1 = Cartographic.fromCartesian(positions[i]);
    const cart2 = Cartographic.fromCartesian(positions[i + 1]);
    const distance = calculateDistance(
      CesiumMath.toDegrees(cart1.latitude), CesiumMath.toDegrees(cart1.longitude),
      CesiumMath.toDegrees(cart2.latitude), CesiumMath.toDegrees(cart2.longitude)
    );
    totalDistance += distance;
  }
  
  totalDistance *= 1.2;
  
  displayRouteInfo({
    distance: { text: `${Math.round(totalDistance)}m` },
    duration: { text: `${Math.ceil(totalDistance / 80)} min` }
  });
  
  // Create enhanced Cesium Man for this route
  createCesiumMan(viewer, positions);
  
  viewer.zoomTo(currentRouteEntity);
  console.log(`📏 Enhanced direct route displayed with Enhanced Cesium Man: ${startBuilding.name} → ${endBuilding.name}`);
}

// Add route markers for ORS routes
function addRouteMarkers(viewer, startBuilding, endBuilding) {
  viewer.entities.add({
    name: "Route Start",
    position: Cartesian3.fromDegrees(startBuilding.position[0], startBuilding.position[1], 10),
    billboard: {
      image: createRouteMarker('START', '#27AE60'),
      width: 60,
      height: 60,
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      verticalOrigin: VerticalOrigin.BOTTOM,
    },
    label: {
      text: startBuilding.name.split(' - ')[0],
      font: "12pt Arial Bold",
      fillColor: Color.WHITE,
      outlineColor: Color.fromCssColorString("#27AE60"),
      outlineWidth: 2,
      style: LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cartesian2(0, -70),
      heightReference: HeightReference.CLAMP_TO_GROUND,
    }
  });
  
  viewer.entities.add({
    name: "Route End",
    position: Cartesian3.fromDegrees(endBuilding.position[0], endBuilding.position[1], 10),
    billboard: {
      image: createRouteMarker('END', '#E74C3C'),
      width: 60,
      height: 60,
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      verticalOrigin: VerticalOrigin.BOTTOM,
    },
    label: {
      text: endBuilding.name.split(' - ')[0],
      font: "12pt Arial Bold",
      fillColor: Color.WHITE,
      outlineColor: Color.fromCssColorString("#E74C3C"),
      outlineWidth: 2,
      style: LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cartesian2(0, -90),
      heightReference: HeightReference.CLAMP_TO_GROUND,
    }
  });
}

// Display route information
function displayRouteInfo(leg) {
  const routeInfo = document.getElementById('route-info');
  const routeDetails = document.getElementById('route-details');
  const clearBtn = document.getElementById('clear-route-btn');
  const walkBtn = document.getElementById('walk-animation-btn');
  const cameraModeBtn = document.getElementById('camera-mode-btn');
  
  routeDetails.innerHTML = `
    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
      <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">📏 Distance:</span>
      <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${leg.distance.text}</span>
    </div>
    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
      <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">⏱️ Walking Time:</span>
      <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${leg.duration.text}</span>
    </div>
    <div style="font-size: 12px; opacity: 0.9; text-align: center; margin-top: 8px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">
      🚶‍♂️ Enhanced Cesium Man ready to walk with auto first-person view!
    </div>
  `;
  
  routeInfo.style.display = 'block';
  if (clearBtn) {
    clearBtn.style.display = 'block';
    clearBtn.style.visibility = 'visible';
  }
  if (walkBtn) {
    walkBtn.style.display = 'block';
    walkBtn.style.visibility = 'visible';
  }
  
  // Reset camera mode button
  if (cameraModeBtn) {
    cameraModeBtn.innerHTML = '👁️ First Person';
    cameraModeBtn.style.display = 'none';
  }
  cameraMode = 'follow'; // Reset to follow mode
}

// Clear route
export function clearRoute(viewer) {
  // Clear camera reference first
  if (cesiumManEntity) {
    clearCesiumManEntity();
  }
  
  if (currentRouteEntity) {
    viewer.entities.remove(currentRouteEntity);
    currentRouteEntity = null;
  }
  
  // Remove Cesium Man
  if (cesiumManEntity) {
    viewer.entities.remove(cesiumManEntity);
    cesiumManEntity = null;
  }
  
  // Stop animation
  if (isWalkingAnimation) {
    stopWalkingAnimation(viewer);
  }
  
  // Remove camera update listener
  if (cameraUpdateListener) {
    viewer.scene.preRender.removeEventListener(cameraUpdateListener);
    cameraUpdateListener = null;
  }
  
  // Reset viewer
  viewer.trackedEntity = undefined;
  viewer.clock.shouldAnimate = false;
  
  const entitiesToRemove = [];
  viewer.entities.values.forEach(entity => {
    if (entity.name === "Route Start" || entity.name === "Route End") {
      entitiesToRemove.push(entity);
    }
  });
  
  entitiesToRemove.forEach(entity => {
    viewer.entities.remove(entity);
  });
  
  const routeInfo = document.getElementById('route-info');
  const clearBtn = document.getElementById('clear-route-btn');
  const walkBtn = document.getElementById('walk-animation-btn');
  const stopBtn = document.getElementById('stop-walk-btn');
  const cameraModeBtn = document.getElementById('camera-mode-btn');
  
  if (routeInfo) {routeInfo.style.display = 'none';}
  if (clearBtn) {clearBtn.style.display = 'none';}
  if (walkBtn) {walkBtn.style.display = 'none';}
  if (stopBtn) {stopBtn.style.display = 'none';}
  if (cameraModeBtn) {cameraModeBtn.style.display = 'none';}
  
  // Reset camera mode
  cameraMode = 'follow';
  
  console.log('🧹 Route and Enhanced Cesium Man cleared');
}

// Show loading state
function showLoadingState(isLoading) {
  const btn = document.getElementById('get-directions-btn');
  if (isLoading) {
    btn.innerHTML = '⏳ Getting directions...';
    btn.disabled = true;
    btn.style.opacity = '0.7';
  } else {
    btn.innerHTML = '🚶‍♂️ Get Walking Directions';
    btn.disabled = false;
    btn.style.opacity = '1';
  }
}

// Set destination and open route planner
export function setDestinationAndPlan(buildingId) {
  const hideBuildingInfo = window.hideBuildingInfo;
  if (hideBuildingInfo) {hideBuildingInfo();}
  
  toggleBuildingFinder();
  
  const destinationSelect = document.getElementById('destination-select');
  destinationSelect.value = buildingId;
  
  console.log(`🎯 Destination set to Building ${buildingId}`);
}

// Toggle camera mode (legacy function - now automatic with walk)
function toggleCameraMode(viewer) {
  if (!cesiumManEntity) {
    showNotification('Please create a route and start walking first!', 'info');
    return;
  }
  
  showNotification('First-person mode is now automatic when walking starts!', 'info');
}

// Make animation functions globally available
export function makeAnimationFunctionsGlobal(viewer) {
  window.startWalkingAnimation = () => startWalkingAnimation(viewer);
  window.stopWalkingAnimation = () => stopWalkingAnimation(viewer);
  window.toggleCameraMode = () => toggleCameraMode(viewer);
}

// Get route planner state
export function getIsRoutePlannerVisible() {
  return isRoutePlannerVisible;
}

export function getCurrentPosition() {
  return currentPosition;
}

export function setCurrentPosition(position) {
  currentPosition = position;
  // Update the current location text when position changes
  const currentLocationText = document.getElementById('current-location-text');
  if (currentLocationText) {
    currentLocationText.textContent = getCurrentLocationText();
  }
}