// historyHound.js - Historical Buildings Tour System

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

let isHistoryTourActive = false;
let historyInfoBox = null;
let historyBuildingEntities = [];
let buildingSequenceTimeout = null;
let currentBuildingOrbitHandler = null;
let currentBuildingOrbitStartTime = null;
let isOrbitingBuilding = false;

// Historical buildings data with their stories
const historicalBuildings = [
  {
    id: 2,
    name: "Albert College",
    year: "1838",
    story: "Albert College was established in 1838 as an agricultural college, Glasnevin Model Farm. Following a visit by Prince Albert in 1853, it was renamed Albert Agricultural College. This is the oldest building on campus. Today it houses the DCU President's Office as well as the 1838 Staff Restaurant.",
    significance: "Oldest building on campus",
    icon: "🏛️"
  },
  {
    id: 14,
    name: "Henry Grattan Building",
    year: "1981",
    story: "DCU was created as the National Institute for Higher Education, Dublin in 1975, it enrolled its first students in 1980, and was elevated to university status in 1989. Opened in 1981, the Henry Grattan Building was the first new purpose-built educational building on the Glasnevin campus. It connects DCU's modern academic mission with Ireland's rich political history, named to honour the influential Irish politician and statesman, who is said to have lived in the vicinity in the 1700's.",
    significance: "First new educational building",
    icon: "🎓"
  },
  {
    id: 18,
    name: "The John and Aileen O'Reilly Library",
    year: "2000",
    story: "The library building, funded by the O'Reilly Foundation and Atlantic Philanthropies, was opened in the year 2000. It's almost three times the size of the library facility that it replaced and is named after Sir Anthony O'Reilly's parents, John and Aileen, who lived close by on Griffith Avenue.",
    significance: "Modern learning hub",
    icon: "📚"
  },
  {
    id: 34,
    name: "The Helix",
    year: "2002",
    story: "This state of the art performance space was opened in 2002 by the then President of Ireland, Mary McAleese. The building hosts a concert hall, a theatre, and an exhibition space, as well as a cafe which is a busy hub of meeting and activity on the Glasnevin campus.",
    significance: "Premier performance venue",
    icon: "🎭"
  },
  {
    id: 1,
    name: "The Hub and the Sports Pavilion",
    year: "2002",
    story: "The Hub and sports Pavilion was opened in 2002 to provide further space for social interaction for the DCU student population. The building adjoins an older building, the DCU Sports Complex, completed in 1992 which was opened by the then Minister for Finance and future Taoiseach Bertie Ahern in 1993. DCU sports facilities have been utilised by quite a number of high performance athletes over the years, including some Olympians.",
    significance: "Sports and social hub",
    icon: "⚽"
  },
  {
    id: 24,
    name: "The National Institute for Cellular Biotechnology",
    year: "2006",
    story: "The National Institute for Cellular Biotechnology, a €20 million facility, was opened in 2006 by the then Taoiseach Bertie Ahern. Here DCU researchers are engaged in cutting edge research aimed at the better diagnosis and treatment of cancer, diabetes and ocular diseases, and at the development of more efficient and affordable biopharmaceutical production processes.",
    significance: "Advanced research facility",
    icon: "🔬"
  },
  {
    id: 26,
    name: "The School of Nursing",
    year: "2003",
    story: "DCU are proud to have been able to open Ireland's first purpose built School of Nursing in 2003. This building housed the new academic entity which had been established in 2002.",
    significance: "Ireland's first purpose-built nursing school",
    icon: "🏥"
  },
  {
    id: 33,
    name: "The Terence Larkin Theatre",
    year: "1991",
    story: "The 1990s witnessed the largest building programme to date on the Glasnevin Campus with the completion of 18 buildings including The Terence Larkin Theatre, which opened in 1991. It's named after the former Chairman of the DCU Governing Authority and has a capacity of 400.",
    significance: "400-seat performance venue",
    icon: "🎪"
  },
  {
    id: 20,
    name: "Lonsdale Building",
    year: "1998-1999",
    story: "In 1998/9 the so-called Science Block, consisting of the School of Health and Human Performance, the School of Mathematical Sciences, the School of Chemical Sciences, and the School of Biotechnology was opened. At the time it was the largest building on campus at 13,740 square metres.",
    significance: "Largest building at opening",
    icon: "🧪"
  }
];

// Create History Hound tour functionality
export function createHistoryHoundTour(viewer) {
  if (isHistoryTourActive) {
    stopHistoryHoundTour(viewer);
    return;
  }

  console.log("📚 Starting History Hound tour mode");
  
  // Ensure building icons are visible
  ensureBuildingIconsVisible();
  
  // Create history info box
  createHistoryInfoBox();
  
  // Show historical buildings in chronological order
  startHistoricalBuildingSequence(viewer);
  
  isHistoryTourActive = true;
  
  // Show activation feedback
  showHistoryFeedback(true);
}

// Ensure building icons are visible during tour
function ensureBuildingIconsVisible() {
  const viewer = window.viewer;
  if (viewer && viewer.entities) {
    viewer.entities.values.forEach(entity => {
      if (entity.buildingIndex !== undefined) {
        entity.show = true;
      }
    });
  }
  
  if (window.createBuildingIcons) {
    window.createBuildingIcons();
  }
}

// Create history information box
function createHistoryInfoBox() {
  const existingBox = document.getElementById('history-info-box');
  if (existingBox) {
    existingBox.remove();
  }

  historyInfoBox = document.createElement('div');
  historyInfoBox.id = 'history-info-box';
  historyInfoBox.style.cssText = `
    position: fixed;
    top: 20px;
    left: 20px;
    width: 450px;
    max-height: 85vh;
    background: linear-gradient(135deg, #8B4513 0%, #A0522D 100%);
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
  
  historyInfoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h3 style="margin: 0; color: #fff; font-size: 22px; font-weight: bold;">📚 History Hound Tour</h3>
      <button onclick="window.stopHistoryHoundTour(window.viewer)" style="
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
          background: linear-gradient(135deg, #D2691E, #CD853F);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
        ">📜</div>
        <div>
          <div style="font-size: 18px; font-weight: bold;">Dublin City University</div>
          <div style="font-size: 14px; opacity: 0.9;">Historical Journey Through Time</div>
        </div>
      </div>
      <div style="font-size: 13px; line-height: 1.4; opacity: 0.9;">
        Discover the rich history behind DCU's iconic buildings, from the 1838 agricultural college 
        to modern research facilities that define our campus today.
      </div>
    </div>
    
    <div id="history-building-details" style="margin-bottom: 20px;">
      <!-- Building history details will be populated here -->
    </div>
    
    <div style="display: flex; gap: 10px; margin-bottom: 20px;">
      <button onclick="window.pauseHistorySequence()" style="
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
      <button onclick="window.resumeHistorySequence()" style="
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
      🎥 <strong>Tour:</strong> Fly to building then orbit at 350m height<br>
      🏛️ <strong>Buildings:</strong> ${historicalBuildings.length} historic campus buildings<br>
      ⏱️ <strong>Duration:</strong> 15 seconds per building with historical narrative
    </div>
  `;
  
  document.body.appendChild(historyInfoBox);
  
  // Initialize with tour introduction
  updateHistoryBuildingDetails(getTourIntroduction());
}

// Start historical building sequence display
function startHistoricalBuildingSequence(viewer) {
  let buildingIndex = 0;
  const displayDuration = 15000; // 15 seconds per building

  // Sort historical buildings chronologically
  const sortedHistoricalBuildings = [...historicalBuildings].sort((a, b) => {
    const yearA = parseInt(a.year.split('-')[0]);
    const yearB = parseInt(b.year.split('-')[0]);
    return yearA - yearB;
  });

  function showNextHistoricalBuilding() {
    if (!isHistoryTourActive) {return;}

    if (buildingIndex < sortedHistoricalBuildings.length) {
      const historicalBuilding = sortedHistoricalBuildings[buildingIndex];
      const campusBuilding = dcuBuildings.find(b => b.id === historicalBuilding.id);
      
      if (campusBuilding) {
        updateHistoryBuildingDetails(getHistoricalBuildingInfo(historicalBuilding));
        
        // Highlight current building
        highlightHistoricalBuilding(viewer, campusBuilding, historicalBuilding);
        
        // Fly to building then orbit
        flyToBuildingThenOrbit(viewer, campusBuilding);
        
        buildingIndex++;
        buildingSequenceTimeout = setTimeout(showNextHistoricalBuilding, displayDuration);
      } else {
        // Skip if building not found and continue
        buildingIndex++;
        buildingSequenceTimeout = setTimeout(showNextHistoricalBuilding, 1000);
      }
    } else {
      // Reset to tour conclusion after all buildings
      buildingIndex = 0;
      updateHistoryBuildingDetails(getTourConclusion());
      
      // Stop current orbit and fly to DCU center
      stopCurrentBuildingOrbit(viewer);
      flyToDCUCenter(viewer);
      
      buildingSequenceTimeout = setTimeout(showNextHistoricalBuilding, displayDuration);
    }
  }

  // Start the sequence with a delay
  buildingSequenceTimeout = setTimeout(showNextHistoricalBuilding, 2000);
}

// Fly to building then start orbiting
function flyToBuildingThenOrbit(viewer, building) {
  stopCurrentBuildingOrbit(viewer);
  
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      building.position[0],
      building.position[1],
      350
    ),
    orientation: {
      heading: CesiumMath.toRadians(0.0),
      pitch: CesiumMath.toRadians(-90.0),
      roll: 0.0
    },
    duration: 2.5,
    complete: function() {
      startBuildingOrbit(viewer, building);
    }
  });

  console.log(`🎯 Flying to Building ${building.id} then orbiting: ${building.name}`);
}

// Start orbiting around a specific building
function startBuildingOrbit(viewer, building) {
  const buildingCenterPosition = Cartesian3.fromDegrees(
    building.position[0],
    building.position[1],
    50
  );

  isOrbitingBuilding = true;
  currentBuildingOrbitStartTime = performance.now();
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);

  const pitch = CesiumMath.toRadians(-65);
  const range = 250;
  const heading = 0;

  viewer.camera.lookAt(buildingCenterPosition, new HeadingPitchRange(heading, pitch, range));

  currentBuildingOrbitHandler = function(scene, time) {
    if (isOrbitingBuilding && currentBuildingOrbitStartTime !== null && isHistoryTourActive) {
      const currentTime = performance.now();
      const elapsedSeconds = (currentTime - currentBuildingOrbitStartTime) / 1000.0;
      const angularVelocity = 0.5;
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

// Fly to DCU center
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

// Highlight building during history tour
function highlightHistoricalBuilding(viewer, building, historicalBuilding) {
  // Remove previous highlight entities
  historyBuildingEntities.forEach(entity => {
    viewer.entities.remove(entity);
  });
  historyBuildingEntities = [];

  // Create building highlight with historical context
  const highlightEntity = viewer.entities.add({
    name: `History Highlight - ${building.name}`,
    position: Cartesian3.fromDegrees(building.position[0], building.position[1], 30),
    label: {
      text: `${historicalBuilding.icon} ${historicalBuilding.name} (${historicalBuilding.year})`,
      font: "16pt Arial Bold",
      fillColor: Color.GOLD,
      outlineColor: Color.fromCssColorString("#8B4513"),
      outlineWidth: 3,
      style: LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cartesian2(0, -80),
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      scale: 1.2,
      show: true
    },
    ellipse: {
      semiMajorAxis: 30,
      semiMinorAxis: 30,
      material: Color.GOLD.withAlpha(0.3),
      outline: true,
      outlineColor: Color.GOLD,
      outlineWidth: 3,
      heightReference: HeightReference.CLAMP_TO_GROUND
    }
  });

  historyBuildingEntities.push(highlightEntity);
  
  console.log(`🎯 Highlighted historical building: ${historicalBuilding.name} (${historicalBuilding.year})`);
}

// Get tour introduction
function getTourIntroduction() {
  return {
    type: 'introduction',
    title: 'Welcome to History Hound',
    icon: '📚',
    description: 'Embark on a journey through time as we explore the historical significance of Dublin City University\'s most important buildings. From the 1838 agricultural college to cutting-edge research facilities, discover the stories that shaped our campus.',
    stats: [
      { label: 'Historical Buildings', value: historicalBuildings.length },
      { label: 'Oldest Building', value: '1838' },
      { label: 'Newest Featured', value: '2006' },
      { label: 'Tour Duration', value: '~4 minutes' }
    ]
  };
}

// Get tour conclusion
function getTourConclusion() {
  return {
    type: 'conclusion',
    title: 'History Hound Tour Complete',
    icon: '🎓',
    description: 'You\'ve completed the historical journey through DCU\'s most significant buildings. From Albert College\'s agricultural beginnings to modern research facilities, these structures tell the story of Dublin City University\'s evolution from a small agricultural school to a world-class institution.',
    stats: [
      { label: 'Buildings Visited', value: historicalBuildings.length },
      { label: 'Years Covered', value: '168 years' },
      { label: 'Historical Periods', value: 'Georgian to Modern' },
      { label: 'Campus Evolution', value: 'Agricultural to Academic' }
    ]
  };
}

// Get historical building information
function getHistoricalBuildingInfo(historicalBuilding) {
  return {
    type: 'historical',
    title: `Building ${historicalBuilding.id}`,
    subtitle: historicalBuilding.name,
    icon: historicalBuilding.icon,
    year: historicalBuilding.year,
    significance: historicalBuilding.significance,
    story: historicalBuilding.story,
    buildingId: historicalBuilding.id
  };
}

// Update history building details
function updateHistoryBuildingDetails(info) {
  const detailsDiv = document.getElementById('history-building-details');
  if (!detailsDiv) {return;}

  if (info.type === 'introduction') {
    detailsDiv.innerHTML = `
      <div style="background: rgba(210, 180, 140, 0.2); padding: 15px; border-radius: 10px; border-left: 4px solid #D2691E;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="font-size: 28px;">${info.icon}</div>
          <div>
            <div style="font-size: 18px; font-weight: bold;">${info.title}</div>
            <div style="font-size: 14px; opacity: 0.9;">Historical Campus Tour</div>
          </div>
        </div>
        <div style="margin-bottom: 15px; font-size: 13px; line-height: 1.5; opacity: 0.95;">
          ${info.description}
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          ${info.stats.map(stat => `
            <div style="background: rgba(255,255,255,0.1); padding: 8px; border-radius: 6px; text-align: center;">
              <div style="font-size: 16px; font-weight: bold; color: #D2691E;">${stat.value}</div>
              <div style="font-size: 11px; opacity: 0.9;">${stat.label}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (info.type === 'conclusion') {
    detailsDiv.innerHTML = `
      <div style="background: rgba(210, 180, 140, 0.2); padding: 15px; border-radius: 10px; border-left: 4px solid #D2691E;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="font-size: 28px;">${info.icon}</div>
          <div>
            <div style="font-size: 18px; font-weight: bold;">${info.title}</div>
            <div style="font-size: 14px; opacity: 0.9;">Journey Complete</div>
          </div>
        </div>
        <div style="margin-bottom: 15px; font-size: 13px; line-height: 1.5; opacity: 0.95;">
          ${info.description}
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          ${info.stats.map(stat => `
            <div style="background: rgba(255,255,255,0.1); padding: 8px; border-radius: 6px; text-align: center;">
              <div style="font-size: 16px; font-weight: bold; color: #D2691E;">${stat.value}</div>
              <div style="font-size: 11px; opacity: 0.9;">${stat.label}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (info.type === 'historical') {
    detailsDiv.innerHTML = `
      <div style="background: rgba(139, 69, 19, 0.3); padding: 15px; border-radius: 10px; border-left: 4px solid #8B4513;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="
            width: 50px;
            height: 50px;
            background: linear-gradient(135deg, #8B4513, #A0522D);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            border: 2px solid white;
          ">${info.icon}</div>
          <div>
            <div style="font-size: 18px; font-weight: bold;">${info.title}</div>
            <div style="font-size: 14px; opacity: 0.9;">Established ${info.year}</div>
          </div>
        </div>
        
        <div style="margin-bottom: 15px;">
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 8px; color: #D2691E;">${info.subtitle}</div>
          <div style="font-size: 12px; opacity: 0.8; margin-bottom: 10px; font-style: italic;">
            ${info.significance}
          </div>
        </div>
        
        <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; margin-bottom: 12px;">
          <div style="font-size: 13px; line-height: 1.5; text-align: justify;">
            ${info.story}
          </div>
        </div>
        
        <div style="display: flex; justify-content: center; align-items: center; gap: 8px;">
          <div style="width: 20px; height: 20px; background: #D2691E; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 12px;">${info.buildingId}</div>
          <div style="font-size: 11px; opacity: 0.7;">Building ${info.buildingId} • Historical Significance: ${info.year}</div>
        </div>
      </div>
    `;
  }
}

// Stop history hound tour
export function stopHistoryHoundTour(viewer) {
  if (!isHistoryTourActive) {return;}

  console.log("🛑 Stopping History Hound Tour");
  
  isHistoryTourActive = false;

  // Stop current building orbit
  stopCurrentBuildingOrbit(viewer);

  // Clear any pending timeouts
  if (buildingSequenceTimeout) {
    clearTimeout(buildingSequenceTimeout);
    buildingSequenceTimeout = null;
  }

  // Remove highlight entities
  if (viewer) {
    historyBuildingEntities.forEach(entity => {
      viewer.entities.remove(entity);
    });
  }
  historyBuildingEntities = [];

  // Remove info box
  if (historyInfoBox) {
    historyInfoBox.remove();
    historyInfoBox = null;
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
  showHistoryFeedback(false);
}

// Pause/Resume sequence functions
export function pauseHistorySequence() {
  if (isHistoryTourActive) {
    if (buildingSequenceTimeout) {
      clearTimeout(buildingSequenceTimeout);
      buildingSequenceTimeout = null;
    }
    
    isOrbitingBuilding = false;
    
    console.log("⏸️ History tour paused");
    showHistoryStatusFeedback("Tour Paused", "#F39C12");
  }
}

export function resumeHistorySequence() {
  if (isHistoryTourActive && !buildingSequenceTimeout) {
    const viewer = window.viewer;
    if (viewer) {
      if (currentBuildingOrbitHandler) {
        isOrbitingBuilding = true;
        currentBuildingOrbitStartTime = performance.now();
      }
      
      startHistoricalBuildingSequence(viewer);
      console.log("▶️ History tour resumed");
      showHistoryStatusFeedback("Tour Resumed", "#27AE60");
    }
  }
}

// Show history feedback
function showHistoryFeedback(isActive) {
  const existingFeedback = document.getElementById('history-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'history-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: ${isActive ? 'linear-gradient(135deg, #8B4513, #A0522D)' : 'linear-gradient(135deg, #95A5A6, #7F8C8D)'};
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
      <span style="font-size: 20px;">${isActive ? '📚' : '👋'}</span>
      <div>
        <div style="font-size: 16px; margin-bottom: 4px;">
          ${isActive ? 'History Tour Started' : 'History Tour Stopped'}
        </div>
        <div style="font-size: 12px; opacity: 0.9;">
          ${isActive ? 'Exploring DCU historical buildings' : 'Returned to normal view'}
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

// Show history status feedback
function showHistoryStatusFeedback(message, color) {
  const existingFeedback = document.getElementById('history-status-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'history-status-feedback';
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

// Get history tour state
export function getIsHistoryTourActive() {
  return isHistoryTourActive;
}

// Make functions globally available
window.stopHistoryHoundTour = stopHistoryHoundTour;
window.pauseHistorySequence = pauseHistorySequence;
window.resumeHistorySequence = resumeHistorySequence;