// carParkManager.js - Car Park Management System

import {
  Cartesian3,
  HeightReference,
  VerticalOrigin,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  defined,
  Cartesian2,
  Color,
  LabelStyle
} from "cesium";
import { createCarParkIcon } from './utils.js';
import { startBuildingOrbitSequence } from './camera.js';

// Car park data
const dcuCarParks = [
  { 
    id: 1, 
    name: "Car Park 1 - Main Campus", 
    position: [-6.257202, 53.386707], 
    color: "#FF6B35",
    capacity: 150,
    type: "Surface Parking",
    features: ["Staff Parking", "Visitor Spaces", "24/7 Access"],
    hourlyRate: "€2.00/hour",
    dailyRate: "€8.00/day"
  },
  { 
    id: 2, 
    name: "Car Park 2 - Sports Complex", 
    position: [-6.260805, 53.386933], 
    color: "#4ECDC4",
    capacity: 80,
    type: "Surface Parking",
    features: ["Sports Complex Access", "Evening Events", "Weekend Access"],
    hourlyRate: "€1.50/hour",
    dailyRate: "€6.00/day"
  },
  { 
    id: 3, 
    name: "Car Park 3 - Library Area", 
    position: [-6.253191, 53.385172], 
    color: "#45B7D1",
    capacity: 200,
    type: "Multi-Level Parking",
    features: ["Library Access", "Student Parking", "Covered Spaces"],
    hourlyRate: "€1.00/hour",
    dailyRate: "€5.00/day"
  },
  { 
    id: 4, 
    name: "Car Park 4 - South Campus", 
    position: [-6.253734, 53.383895], 
    color: "#96CEB4",
    capacity: 120,
    type: "Surface Parking",
    features: ["Residential Access", "Long-term Parking", "Electric Charging"],
    hourlyRate: "€1.50/hour",
    dailyRate: "€7.00/day"
  }
];

// Car park state
let carParkEntities = [];
let selectedCarParkIndex = -1;
let isCarParksVisible = false;
let carParkClickHandler = null;

// Create car park icons
export function createCarParkIcons(viewer) {
  // Remove existing car park entities
  carParkEntities.forEach(entity => viewer.entities.remove(entity));
  carParkEntities = [];

  if (!isCarParksVisible) {
    console.log("🚗 Car parks are hidden");
    return;
  }

  dcuCarParks.forEach((carPark, index) => {
    const isSelected = selectedCarParkIndex === index;
    
    const entity = viewer.entities.add({
      name: carPark.name,
      position: Cartesian3.fromDegrees(carPark.position[0], carPark.position[1], 20),
      billboard: {
        image: createCarParkIcon(carPark.id, carPark.color, isSelected),
        width: isSelected ? 80 : 70,
        height: isSelected ? 80 : 70,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
      label: {
        text: carPark.name,
        font: "12pt Arial Bold",
        fillColor: Color.WHITE,
        outlineColor: Color.fromCssColorString("#FF6B35"),
        outlineWidth: 2,
        style: LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cartesian2(0, -90),
        heightReference: HeightReference.CLAMP_TO_GROUND,
        show: isSelected
      }
    });
    
    entity.carParkIndex = index;
    carParkEntities.push(entity);
  });
  
  console.log(`🚗 Created ${carParkEntities.length} car park icons`);
}

// Setup car park click handler
export function setupCarParkClickHandler(viewer, showCarParkInfo, updateInstructions) {
  if (carParkClickHandler) {
    carParkClickHandler.destroy();
  }

  carParkClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  carParkClickHandler.setInputAction(function(event) {
    if (!isCarParksVisible) {return;}

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.carParkIndex)) {
      const clickedIndex = pickedObject.id.carParkIndex;
      const carPark = dcuCarParks[clickedIndex];
      
      selectedCarParkIndex = clickedIndex;
      showCarParkInfo(carPark);
      createCarParkIcons(viewer);
      
      // Zoom to car park
      startBuildingOrbitSequence(viewer, carPark);
      
      console.log(`🚗 Car Park Selected: "${carPark.name}" (ID: ${carPark.id})`);
      
      updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return carParkClickHandler;
}

// Toggle car parks visibility
export function toggleCarParksVisibility(viewer, updateInstructions) {
  isCarParksVisible = !isCarParksVisible;
  
  if (isCarParksVisible) {
    console.log("🚗 Car parks are now VISIBLE");
    createCarParkIcons(viewer);
  } else {
    console.log("🚗 Car parks are now HIDDEN");
    selectedCarParkIndex = -1;
    carParkEntities.forEach(entity => viewer.entities.remove(entity));
    carParkEntities = [];
    hideCarParkInfo();
  }
  
  updateInstructions();
  showCarParkToggleFeedback(isCarParksVisible);
}

// Show car park toggle feedback
function showCarParkToggleFeedback(isVisible) {
  const existingFeedback = document.getElementById('car-park-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'car-park-toggle-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '140px';
  feedback.style.right = '20px';
  feedback.style.background = isVisible ? 'rgba(255, 107, 53, 0.9)' : 'rgba(158, 158, 158, 0.9)';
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
      <span>${isVisible ? '🚗' : '🚫'}</span>
      <span>Car Parks ${isVisible ? 'Visible' : 'Hidden'}</span>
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

// Show car park information in UI
export function showCarParkInfo(carPark) {
  let infoBox = document.getElementById('car-park-info-box');
  if (!infoBox) {
    infoBox = createCarParkInfoBox();
  }
  
  const detailsDiv = document.getElementById('car-park-details');
  
  // Generate current availability (mock data)
  const occupancyRate = Math.floor(Math.random() * 40) + 40; // 40-80% occupied
  const availableSpaces = Math.floor(carPark.capacity * (100 - occupancyRate) / 100);
  const occupiedSpaces = carPark.capacity - availableSpaces;
  
  detailsDiv.innerHTML = `
    <div style="text-align: center; margin-bottom: 15px;">
      <div style="
        width: 70px;
        height: 70px;
        background: ${carPark.color};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 28px;
        margin: 0 auto 10px auto;
        border: 3px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      ">🚗</div>
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">${carPark.name}</div>
      <div style="font-size: 14px; opacity: 0.8;">${carPark.type}</div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">🏁 Total Capacity:</span>
        <span>${carPark.capacity} spaces</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">✅ Available:</span>
        <span style="color: #4CAF50; font-weight: bold;">${availableSpaces} spaces</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="font-weight: bold;">🚗 Occupied:</span>
        <span style="color: #FF6B35; font-weight: bold;">${occupiedSpaces} spaces</span>
      </div>
      <div style="background: rgba(0,0,0,0.2); border-radius: 6px; height: 8px; margin-top: 8px;">
        <div style="
          background: linear-gradient(90deg, #4CAF50 0%, #FFC107 70%, #FF6B35 100%);
          height: 100%;
          border-radius: 6px;
          width: ${occupancyRate}%;
          transition: width 0.3s ease;
        "></div>
      </div>
      <div style="text-align: center; font-size: 12px; margin-top: 5px; opacity: 0.8;">
        ${occupancyRate}% occupied
      </div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; margin-bottom: 15px;">
      <div style="font-weight: bold; margin-bottom: 8px;">💰 Parking Rates</div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
        <span>Hourly:</span>
        <span style="font-weight: bold; color: #4CAF50;">${carPark.hourlyRate}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span>Daily:</span>
        <span style="font-weight: bold; color: #4CAF50;">${carPark.dailyRate}</span>
      </div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <div style="font-weight: bold; margin-bottom: 8px;">🎯 Features</div>
      ${carPark.features.map(feature => `
        <div style="
          background: rgba(255,255,255,0.1);
          padding: 6px 10px;
          border-radius: 4px;
          margin-bottom: 4px;
          font-size: 13px;
          display: flex;
          align-items: center;
          gap: 8px;
        ">
          <span style="color: #4CAF50;">•</span>
          <span>${feature}</span>
        </div>
      `).join('')}
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 10px; border-radius: 6px; font-size: 12px; opacity: 0.9;">
      💡 <strong>Tip:</strong> Availability updates every 5 minutes. Payment accepted by card, app, or coins.
    </div>
  `;
  
  infoBox.style.display = 'block';
  
  console.log(`🚗 Car park info displayed for: ${carPark.name}`);
}

// Create car park info box
function createCarParkInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'car-park-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 80vh;
    background: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%);
    border: 2px solid #fff;
    border-radius: 12px;
    padding: 20px;
    z-index: 99999;
    font-family: 'Arial', sans-serif;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
    color: white;
    display: none;
    overflow-y: auto;
  `;
  
  infoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold;">🚗 Car Park Information</h3>
      <button onclick="hideCarParkInfo()" style="
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
      ">×</button>
    </div>
    
    <div id="car-park-details">
      <!-- Car park details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Hide car park information
export function hideCarParkInfo() {
  const infoBox = document.getElementById('car-park-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  selectedCarParkIndex = -1;
}

// Getters for state
export function getSelectedCarParkIndex() {
  return selectedCarParkIndex;
}

export function getIsCarParksVisible() {
  return isCarParksVisible;
}

// Cleanup function
export function cleanupCarParks(viewer) {
  if (carParkClickHandler) {
    carParkClickHandler.destroy();
    carParkClickHandler = null;
  }
  
  carParkEntities.forEach(entity => viewer.entities.remove(entity));
  carParkEntities = [];
  
  hideCarParkInfo();
}

// Make functions globally available for HTML onclick handlers
window.hideCarParkInfo = hideCarParkInfo;