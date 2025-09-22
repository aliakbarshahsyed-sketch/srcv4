// campusOverview.js - Campus Overview with Fly-To and Building Orbit

import {
  Cartesian3,
  Math as CesiumMath,
  Matrix4,
  HeadingPitchRange,
  JulianDate,
  Color,
  LabelStyle,
  Cartesian2,
  HeightReference,
  VerticalOrigin
} from "cesium";
import { dcuBuildings, DEFAULTS } from './config.js';

let isOverviewActive = false;
let overviewInfoBox = null;
let overviewBuildingEntities = [];
let buildingSequenceTimeout = null;
let currentBuildingOrbitHandler = null;
let currentBuildingOrbitStartTime = null;
let isOrbitingBuilding = false;

// Create Campus Overview functionality
export function createCampusOverview(viewer) {
  if (isOverviewActive) {
    stopCampusOverview(viewer);
    return;
  }

  console.log("🏛️ Starting Campus Overview mode");
  
  // Enable building icons if they're hidden
  ensureBuildingIconsVisible();
  
  // Create overview info box
  createOverviewInfoBox();
  
  // Show building details in sequence with fly-to and orbit functionality
  startBuildingSequence(viewer);
  
  isOverviewActive = true;
  
  // Show activation feedback
  showOverviewFeedback(true);
}

// Ensure building icons are visible during overview
function ensureBuildingIconsVisible() {
  const viewer = window.viewer;
  if (viewer && viewer.entities) {
    viewer.entities.values.forEach(entity => {
      if (entity.buildingIndex !== undefined) {
        entity.show = true;
      }
    });
  }
  
  // Also call the global building icons creation if available
  if (window.createBuildingIcons) {
    window.createBuildingIcons();
  }
}

// Create overview information box
function createOverviewInfoBox() {
  // Remove existing box if it exists
  const existingBox = document.getElementById('campus-overview-box');
  if (existingBox) {
    existingBox.remove();
  }

  overviewInfoBox = document.createElement('div');
  overviewInfoBox.id = 'campus-overview-box';
  overviewInfoBox.style.cssText = `
    position: fixed;
    top: 20px;
    left: 20px;
    width: 400px;
    max-height: 85vh;
    background: linear-gradient(135deg, #2C3E50 0%, #34495E 100%);
    border: 3px solid #fff;
    border-radius: 15px;
    padding: 25px;
    z-index: 99999;
    font-family: Arial, sans-serif;
    box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(15px);
    color: white;
    overflow-y: auto;
  `;
  
  overviewInfoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h3 style="margin: 0; color: #fff; font-size: 22px; font-weight: bold;">🏛️ DCU Campus Overview</h3>
      <button onclick="window.stopCampusOverview(window.viewer)" style="
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 35px;
        height: 35px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 18px;
        font-weight: bold;
        transition: all 0.3s ease;
      " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">×</button>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 10px; margin-bottom: 20px;">
      <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
        <div style="
          width: 50px;
          height: 50px;
          background: linear-gradient(135deg, #3498DB, #2980B9);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
        ">🎓</div>
        <div>
          <div style="font-size: 18px; font-weight: bold;">Dublin City University</div>
          <div style="font-size: 14px; opacity: 0.9;">Glasnevin Campus</div>
        </div>
      </div>
      <div style="font-size: 13px; line-height: 1.4; opacity: 0.9;">
        Established in 1989, DCU is a leading Irish university known for innovation in education, 
        research excellence, and strong industry partnerships.
      </div>
    </div>
    
    <div id="overview-building-details" style="margin-bottom: 20px;">
      <!-- Building details will be populated here -->
    </div>
    
    <div style="display: flex; gap: 10px; margin-bottom: 20px;">
      <button onclick="window.pauseOverviewSequence()" style="
        flex: 1;
        padding: 10px;
        background: linear-gradient(135deg, #F39C12 0%, #E67E22 100%);
        border: none;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
      " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0px)'">
        ⏸️ Pause Tour
      </button>
      <button onclick="window.resumeOverviewSequence()" style="
        flex: 1;
        padding: 10px;
        background: linear-gradient(135deg, #27AE60 0%, #2ECC71 100%);
        border: none;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.3s ease;
      " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0px)'">
        ▶️ Resume
      </button>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; font-size: 12px; opacity: 0.9;">
      🎥 <strong>Camera:</strong> Fly to building then orbit at 350m height<br>
      🏢 <strong>Buildings:</strong> Touring ${dcuBuildings.length} campus buildings<br>
      ⏱️ <strong>Duration:</strong> 5 seconds per building with orbit
    </div>
  `;
  
  document.body.appendChild(overviewInfoBox);
  
  // Initialize with campus statistics
  updateOverviewBuildingDetails(getCampusStatistics());
}

// Start building sequence display with fly-to and orbit functionality
function startBuildingSequence(viewer) {
  let buildingIndex = 0;
  const displayDuration = 15000; // 5 seconds per building

  function showNextBuilding() {
    if (!isOverviewActive) {return;}

    if (buildingIndex < dcuBuildings.length) {
      const building = dcuBuildings[buildingIndex];
      updateOverviewBuildingDetails(getBuildingOverviewInfo(building));
      
      // Highlight current building
      highlightBuildingInOverview(viewer, building);
      
      // First fly to the building, then start orbiting
      flyToBuildingThenOrbit(viewer, building);
      
      buildingIndex++;
      buildingSequenceTimeout = setTimeout(showNextBuilding, displayDuration);
    } else {
      // Reset to campus statistics after all buildings
      buildingIndex = 0;
      updateOverviewBuildingDetails(getCampusStatistics());
      
      // Stop current orbit and fly to DCU center
      stopCurrentBuildingOrbit(viewer);
      flyToDCUCenter(viewer);
      
      buildingSequenceTimeout = setTimeout(showNextBuilding, displayDuration);
    }
  }

  // Start the sequence
  buildingSequenceTimeout = setTimeout(showNextBuilding, 2000); // Initial delay
}

// Fly to building then start orbiting around it
function flyToBuildingThenOrbit(viewer, building) {
  // Stop any current orbit
  stopCurrentBuildingOrbit(viewer);
  
  // First fly to the building
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      building.position[0],
      building.position[1],
      350 // 350 meters height as requested
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0), // Slight downward angle for better view
      roll: 0.0
    },
    duration: 2.5, // 2-3 seconds fly time
    complete: function() {
      // After flying to the building, start orbiting around it
      startBuildingOrbit(viewer, building);
    }
  });

  console.log(`🎯 Flying to Building ${building.id} then orbiting: ${building.name}`);
}

// Start orbiting around a specific building (similar to DCU campus orbit)
function startBuildingOrbit(viewer, building) {
  const buildingCenterPosition = Cartesian3.fromDegrees(
    building.position[0],
    building.position[1],
    50 // Building center height
  );

  isOrbitingBuilding = true;
  currentBuildingOrbitStartTime = performance.now();
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);

  // Set initial camera position around the building
  const pitch = CesiumMath.toRadians(-65); // Slight downward angle
  const range = 250; // 350 meters height as requested
  const heading = 0;

  viewer.camera.lookAt(buildingCenterPosition, new HeadingPitchRange(heading, pitch, range));

  currentBuildingOrbitHandler = function(scene, time) {
    if (isOrbitingBuilding && currentBuildingOrbitStartTime !== null && isOverviewActive) {
      const currentTime = performance.now();
      const elapsedSeconds = (currentTime - currentBuildingOrbitStartTime) / 1000.0;
      const angularVelocity = 0.5; // Orbit speed (similar to campus orbit)
      const currentHeading = elapsedSeconds * angularVelocity;

      viewer.camera.lookAt(buildingCenterPosition, new HeadingPitchRange(currentHeading, pitch, range));
    }
  };

  viewer.scene.preRender.addEventListener(currentBuildingOrbitHandler);
  console.log(`🌍 Started orbiting around Building ${building.id} at 350m height`);
}

// Stop current building orbit
function stopCurrentBuildingOrbit(viewer) {
  isOrbitingBuilding = false;
  currentBuildingOrbitStartTime = null;

  if (currentBuildingOrbitHandler && viewer) {
    viewer.scene.preRender.removeEventListener(currentBuildingOrbitHandler);
    currentBuildingOrbitHandler = null;
  }

  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
}

// Fly to DCU center for overview
function flyToDCUCenter(viewer) {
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
    duration: 3.0
  });

  console.log(`🌍 Flying to DCU campus center view`);
}

// Highlight building during overview
function highlightBuildingInOverview(viewer, building) {
  // Remove previous highlight entities
  overviewBuildingEntities.forEach(entity => {
    viewer.entities.remove(entity);
  });
  overviewBuildingEntities = [];

  // Create building highlight
  const highlightEntity = viewer.entities.add({
    name: `Overview Highlight - ${building.name}`,
    position: Cartesian3.fromDegrees(building.position[0], building.position[1], 30),
    label: {
      text: `🏢 ${building.name.split(' - ')[0]}`,
      font: "16pt Arial Bold",
      fillColor: Color.YELLOW,
      outlineColor: Color.BLACK,
      outlineWidth: 3,
      style: LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cartesian2(0, -80),
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      scale: 1.2,
      show: true
    },
    // Add a pulsing circle around the building
    ellipse: {
      semiMajorAxis: 25,
      semiMinorAxis: 25,
      material: Color.YELLOW.withAlpha(0.3),
      outline: true,
      outlineColor: Color.YELLOW,
      outlineWidth: 3,
      heightReference: HeightReference.CLAMP_TO_GROUND
    }
  });

  overviewBuildingEntities.push(highlightEntity);
  
  console.log(`🎯 Highlighted building: ${building.name}`);
}

// Get campus statistics
function getCampusStatistics() {
  const academicBuildings = dcuBuildings.filter(b => 
    b.name.includes('Building') || b.name.includes('College') || b.name.includes('School')
  ).length;
  
  const residentialBuildings = dcuBuildings.filter(b => 
    b.name.includes('Residence') || b.name.includes('Accommodation')
  ).length;
  
  const facilitiesBuildings = dcuBuildings.filter(b => 
    b.name.includes('Centre') || b.name.includes('Complex') || b.name.includes('Library')
  ).length;

  return {
    type: 'statistics',
    title: 'Campus Statistics',
    icon: '📊',
    details: [
      { label: 'Total Buildings', value: dcuBuildings.length },
      { label: 'Academic Buildings', value: academicBuildings },
      { label: 'Residential Buildings', value: residentialBuildings },
      { label: 'Facilities & Services', value: facilitiesBuildings },
      { label: 'Campus Area', value: '85 acres' },
      { label: 'Student Population', value: '17,000+' }
    ],
    description: 'DCU Glasnevin Campus is home to diverse academic and residential facilities, supporting thousands of students and staff in their educational journey.'
  };
}

// Get building overview information
function getBuildingOverviewInfo(building) {
  const buildingTypes = {
    'Stokes': { type: 'Academic', dept: 'Computer Science & Engineering', icon: '💻' },
    'Hamilton': { type: 'Academic', dept: 'Mathematics & Physics', icon: '🔬' },
    'Business School': { type: 'Academic', dept: 'Business & Management', icon: '💼' },
    'Library': { type: 'Academic Support', dept: 'Learning Resources', icon: '📚' },
    'Residence': { type: 'Accommodation', dept: 'Student Housing', icon: '🏠' },
    'Restaurant': { type: 'Dining', dept: 'Food Services', icon: '🍽️' },
    'Sports': { type: 'Recreation', dept: 'Sports & Fitness', icon: '⚽' },
    'Theatre': { type: 'Arts', dept: 'Performing Arts', icon: '🎭' },
    'Helix': { type: 'Arts & Events', dept: 'Performance Venue', icon: '🎪' }
  };

  // Determine building type based on name
  let buildingInfo = { type: 'General', dept: 'Campus Facility', icon: '🏢' };
  
  for (const [key, info] of Object.entries(buildingTypes)) {
    if (building.name.toLowerCase().includes(key.toLowerCase())) {
      buildingInfo = info;
      break;
    }
  }

  return {
    type: 'building',
    title: `Building ${building.id}`,
    subtitle: building.name.split(' - ')[0],
    icon: buildingInfo.icon,
    buildingType: buildingInfo.type,
    department: buildingInfo.dept,
    coordinates: `${building.position[0].toFixed(6)}, ${building.position[1].toFixed(6)}`,
    fullName: building.name,
    color: building.color
  };
}

// Update overview building details
function updateOverviewBuildingDetails(info) {
  const detailsDiv = document.getElementById('overview-building-details');
  if (!detailsDiv) {return;}

  if (info.type === 'statistics') {
    detailsDiv.innerHTML = `
      <div style="background: rgba(52, 152, 219, 0.2); padding: 15px; border-radius: 10px; border-left: 4px solid #3498DB;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="font-size: 28px;">${info.icon}</div>
          <div>
            <div style="font-size: 18px; font-weight: bold;">${info.title}</div>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
          ${info.details.map(detail => `
            <div style="background: rgba(255,255,255,0.1); padding: 8px; border-radius: 6px; text-align: center;">
              <div style="font-size: 16px; font-weight: bold; color: #3498DB;">${detail.value}</div>
              <div style="font-size: 11px; opacity: 0.9;">${detail.label}</div>
            </div>
          `).join('')}
        </div>
        <div style="font-size: 12px; line-height: 1.4; opacity: 0.9;">
          ${info.description}
        </div>
      </div>
    `;
  } else if (info.type === 'building') {
    detailsDiv.innerHTML = `
      <div style="background: rgba(46, 204, 113, 0.2); padding: 15px; border-radius: 10px; border-left: 4px solid #2ECC71;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="
            width: 45px;
            height: 45px;
            background: ${info.color};
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            font-weight: bold;
            color: white;
            border: 2px solid white;
          ">${info.title.replace('Building ', '')}</div>
          <div>
            <div style="font-size: 18px; font-weight: bold;">${info.title}</div>
            <div style="font-size: 14px; opacity: 0.9;">${info.buildingType}</div>
          </div>
        </div>
        
        <div style="margin-bottom: 12px;">
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 6px;">${info.icon} ${info.subtitle}</div>
          <div style="font-size: 13px; opacity: 0.9; line-height: 1.3;">${info.fullName}</div>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
          <div style="background: rgba(255,255,255,0.1); padding: 8px; border-radius: 6px;">
            <div style="font-size: 11px; opacity: 0.8; margin-bottom: 2px;">Department</div>
            <div style="font-size: 13px; font-weight: bold;">${info.department}</div>
          </div>
          <div style="background: rgba(255,255,255,0.1); padding: 8px; border-radius: 6px;">
            <div style="font-size: 11px; opacity: 0.8; margin-bottom: 2px;">Building ID</div>
            <div style="font-size: 13px; font-weight: bold;">#${info.title.replace('Building ', '')}</div>
          </div>
        </div>
        
        <div style="font-size: 11px; opacity: 0.7; font-family: monospace; text-align: center;">
          📍 ${info.coordinates}
        </div>
      </div>
    `;
  }
}

// Stop campus overview
export function stopCampusOverview(viewer) {
  if (!isOverviewActive) {return;}

  console.log("🛑 Stopping Campus Overview");
  
  isOverviewActive = false;

  // Stop current building orbit
  stopCurrentBuildingOrbit(viewer);

  // Clear any pending timeouts
  if (buildingSequenceTimeout) {
    clearTimeout(buildingSequenceTimeout);
    buildingSequenceTimeout = null;
  }

  // Remove highlight entities
  if (viewer) {
    overviewBuildingEntities.forEach(entity => {
      viewer.entities.remove(entity);
    });
  }
  overviewBuildingEntities = [];

  // Remove info box
  if (overviewInfoBox) {
    overviewInfoBox.remove();
    overviewInfoBox = null;
  }

  // Reset camera to default view
  if (viewer) {
    setTimeout(() => {
      if (window.setStokesCamera) {
        window.setStokesCamera(viewer);
      }
    }, 100);
  }

  // Show deactivation feedback
  showOverviewFeedback(false);
}

// Pause/Resume sequence functions
export function pauseOverviewSequence() {
  if (isOverviewActive) {
    // Pause the building sequence
    if (buildingSequenceTimeout) {
      clearTimeout(buildingSequenceTimeout);
      buildingSequenceTimeout = null;
    }
    
    // Pause the current orbit
    isOrbitingBuilding = false;
    
    console.log("⏸️ Overview tour paused");
    showOverviewStatusFeedback("Tour Paused", "#F39C12");
  }
}

export function resumeOverviewSequence() {
  if (isOverviewActive && !buildingSequenceTimeout) {
    const viewer = window.viewer;
    if (viewer) {
      // Resume the orbit if we were orbiting
      if (currentBuildingOrbitHandler) {
        isOrbitingBuilding = true;
        currentBuildingOrbitStartTime = performance.now(); // Reset timer
      }
      
      // Resume the building sequence
      startBuildingSequence(viewer);
      console.log("▶️ Overview tour resumed");
      showOverviewStatusFeedback("Tour Resumed", "#27AE60");
    }
  }
}

// Show overview feedback
function showOverviewFeedback(isActive) {
  const existingFeedback = document.getElementById('overview-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'overview-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: ${isActive ? 'linear-gradient(135deg, #2C3E50, #34495E)' : 'linear-gradient(135deg, #95A5A6, #7F8C8D)'};
    color: white;
    padding: 15px 20px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: bold;
    z-index: 100000;
    transition: all 0.3s ease;
    transform: translateX(100%);
    box-shadow: 0 6px 20px rgba(0,0,0,0.3);
    border: 2px solid rgba(255,255,255,0.3);
    max-width: 300px;
  `;
  
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <span style="font-size: 20px;">${isActive ? '🏛️' : '🏁'}</span>
      <div>
        <div style="font-size: 16px; margin-bottom: 4px;">
          ${isActive ? 'Campus Tour Started' : 'Campus Tour Stopped'}
        </div>
        <div style="font-size: 12px; opacity: 0.9;">
          ${isActive ? 'Flying to buildings then orbiting at 350m' : 'Returned to normal view'}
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
  }, isActive ? 4000 : 3000);
}

// Show overview status feedback
function showOverviewStatusFeedback(message, color) {
  const existingFeedback = document.getElementById('overview-status-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'overview-status-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 120px;
    right: 20px;
    background: ${color};
    color: white;
    padding: 12px 18px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: bold;
    z-index: 100000;
    transition: all 0.3s ease;
    transform: translateX(100%);
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
  `;
  
  feedback.textContent = message;
  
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

// Get overview state
export function getIsOverviewActive() {
  return isOverviewActive;
}

// Make functions globally available
window.stopCampusOverview = stopCampusOverview;
window.pauseOverviewSequence = pauseOverviewSequence;
window.resumeOverviewSequence = resumeOverviewSequence;