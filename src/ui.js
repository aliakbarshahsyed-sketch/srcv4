// ui.js - User Interface Components

import { dcuBuildings, DEFAULTS } from './config.js';

// Create side information box
export function createSideInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'building-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 350px;
    background: linear-gradient(135deg, #1f4e79 0%, #2c5aa0 100%);
    border: 2px solid #fff;
    border-radius: 12px;
    padding: 20px;
    color: white;
    font-family: 'Arial', sans-serif;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    display: none;
    transition: all 0.3s ease-in-out;
    backdrop-filter: blur(10px);
  `;
  
  infoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold;">🏢 Building Information</h3>
      <button onclick="hideBuildingInfo()" style="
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
    
    <div id="building-details">
      <!-- Building details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Show building information in side box
export function showBuildingInfo(building) {
  let infoBox = document.getElementById('building-info-box');
  if (!infoBox) {
    infoBox = createSideInfoBox();
  }
  
  const detailsDiv = document.getElementById('building-details');
  const isCurrentPosition = building.id === DEFAULTS.CURRENT_POSITION;
  
  detailsDiv.innerHTML = `
    <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
      <div style="display: flex; align-items: center; margin-bottom: 10px;">
        <div style="
          width: 40px;
          height: 40px;
          background: ${isCurrentPosition ? '#27AE60' : building.color};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 18px;
          margin-right: 15px;
          border: 2px solid white;
          ${isCurrentPosition ? 'box-shadow: 0 0 10px rgba(39, 174, 96, 0.5);' : ''}
        ">${building.id}</div>
        <div>
          <div style="font-size: 14px; opacity: 0.8;">Building Number</div>
          <div style="font-size: 20px; font-weight: bold;">#${building.id}</div>
          ${isCurrentPosition ? '<div style="font-size: 12px; color: #27AE60; font-weight: bold;">📍 YOUR LOCATION</div>' : ''}
        </div>
      </div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <div style="font-size: 14px; opacity: 0.8; margin-bottom: 5px;">🏢 Building Name</div>
      <div style="font-size: 16px; font-weight: bold; line-height: 1.3;">${building.name}</div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <div style="font-size: 14px; opacity: 0.8; margin-bottom: 5px;">🗺️ Location Coordinates</div>
      <div style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 6px; font-family: monospace;">
        <div style="margin-bottom: 3px;">Longitude: ${building.position[0].toFixed(6)}</div>
        <div>Latitude: ${building.position[1].toFixed(6)}</div>
      </div>
    </div>
    
    ${!isCurrentPosition ? `
    <div style="margin-bottom: 15px;">
      <button onclick="setDestinationAndPlan(${building.id})" style="
        width: 100%;
        padding: 10px;
        background: linear-gradient(135deg, #27AE60 0%, #2ECC71 100%);
        border: none;
        border-radius: 6px;
        color: white;
        font-weight: bold;
        cursor: pointer;
        font-size: 14px;
      ">🚶‍♂️ Get Directions Here</button>
    </div>
    ` : ''}
    
    <div style="margin-bottom: 15px;">
      <div style="font-size: 14px; opacity: 0.8; margin-bottom: 5px;">🏛️ Campus</div>
      <div style="font-size: 16px; font-weight: bold;">DCU Glasnevin Campus</div>
      <div style="font-size: 14px; opacity: 0.9;">Whitehall, Dublin, Co. Dublin, D09 V209, Ireland</div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 10px; border-radius: 6px; text-align: center;">
      <div style="font-size: 12px; opacity: 0.8;">📌 Eircode: D09 YP80</div>
    </div>
  `;
  
  infoBox.style.display = 'block';
  
  // Add animation
  setTimeout(() => {
    infoBox.style.transform = 'translateX(0)';
    infoBox.style.opacity = '1';
  }, 10);
  
  console.log(`📋 Building information displayed for Building ${building.id}`);
}

// Hide building information box
export function hideBuildingInfo() {
  const infoBox = document.getElementById('building-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
}

// Update instructions based on current state
export function updateInstructions(isEditingBuildings, isOrbiting, selectedBuildingIndex) {
  const welcomeEntity = window.viewer?.entities.getById("welcome-message");
  if (welcomeEntity) {
    let text = "";
    
    if (isEditingBuildings) {
      text += "📍 EDITING MODE\n";
      if (selectedBuildingIndex >= 0) {
        text += `Selected: Building ${dcuBuildings[selectedBuildingIndex].id}\n`;
        text += "";
      } else {
        text += "n";
      }
    } else if (isOrbiting) {
      text += "";
    } else {
      text += "";
      text += "";
      text += "";
      text += "";
      text += "";
    }
    
    welcomeEntity.label.text = text;
  }
}