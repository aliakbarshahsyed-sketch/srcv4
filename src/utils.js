// utils.js - Utility Functions

import { Color } from "cesium";

// Show notification system
export function showNotification(message, type = "info") {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed; top: 20px; right: 20px; padding: 15px 20px;
    border-radius: 5px; color: white; font-weight: bold; z-index: 10000;
    background-color: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
  `;
  
  document.body.appendChild(notification);
  setTimeout(() => document.body.removeChild(notification), 3000);
}

// Decode Google polyline
export function decodePolyline(encoded) {
  const points = [];
  let index = 0, len = encoded.length;
  let lat = 0, lng = 0;
  
  while (index < len) {
    let b, shift = 0, result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;
    
    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;
    
    points.push({lat: lat / 1E5, lng: lng / 1E5});
  }
  
  return points;
}

// Calculate distance between two coordinates
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

// Create route marker icon
export function createRouteMarker(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 60;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  
  // Draw marker background
  ctx.beginPath();
  ctx.arc(30, 30, 25, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Draw text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 30, 30);
  
  return canvas.toDataURL();
}

// Create building icon
export function createBuildingIcon(buildingId, color, isSelected, isCurrentPosition) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 60 : 50;
  canvas.height = isSelected ? 60 : 50;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = isSelected ? 25 : 20;
  
  // Draw building icon background
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.fillStyle = isCurrentPosition ? '#27AE60' : color;
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#FFFFFF' : '#000000';
  ctx.lineWidth = isSelected ? 4 : 2;
  ctx.stroke();
  
  // Add current position indicator
  if (isCurrentPosition) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 5, 0, 2 * Math.PI);
    ctx.strokeStyle = '#27AE60';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Draw building number
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '16px' : '14px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(buildingId.toString(), centerX, centerY);
  
  return canvas.toDataURL();
}

// Create car park icon
export function createCarParkIcon(carParkId, color, isSelected) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 80 : 70;
  canvas.height = isSelected ? 80 : 70;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = isSelected ? 35 : 30;
  
  // Draw car park background - circular with parking symbol
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#FFFFFF' : '#2C3E50';
  ctx.lineWidth = isSelected ? 4 : 3;
  ctx.stroke();
  
  // Add selection glow effect
  if (isSelected) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, 2 * Math.PI);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Draw car emoji/icon
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${isSelected ? '32px' : '28px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚗', centerX, centerY - 2);
  
  // Draw "P" symbol at bottom for parking
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '14px' : '12px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', centerX, centerY + (isSelected ? 22 : 20));
  
  // Draw small ID number at top
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '12px' : '10px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(carParkId.toString(), centerX, centerY - (isSelected ? 22 : 20));
  
  return canvas.toDataURL();
}

// Create bus stop icon
export function createBusStopIcon(busStopId, color, isSelected) {
  const canvas = document.createElement('canvas');
  canvas.width = isSelected ? 70 : 60;
  canvas.height = isSelected ? 70 : 60;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = isSelected ? 30 : 25;
  
  // Draw bus stop background - slightly square for distinction
  ctx.beginPath();
  ctx.roundRect(centerX - radius, centerY - radius, radius * 2, radius * 2, 8);
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isSelected ? '#FFFFFF' : '#1B5E20';
  ctx.lineWidth = isSelected ? 4 : 3;
  ctx.stroke();
  
  // Add selection glow effect
  if (isSelected) {
    ctx.beginPath();
    ctx.roundRect(centerX - radius - 5, centerY - radius - 5, (radius + 5) * 2, (radius + 5) * 2, 10);
    ctx.strokeStyle = '#4CAF50';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Draw bus emoji/icon
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${isSelected ? '24px' : '20px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚌', centerX, centerY);
  
  // Draw small ID number at bottom
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isSelected ? '10px' : '8px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(busStopId.toString(), centerX, centerY + (isSelected ? 20 : 18));
  
  return canvas.toDataURL();
}

// Print all building positions
export function printAllBuildingPositions(buildings) {
  console.log("📍 ALL DCU BUILDING POSITIONS:");
  console.log("=====================================");
  console.log("let dcuBuildings = [");
  
  buildings.forEach((building, index) => {
    console.log(`  {`);
    console.log(`    id: ${building.id},`);
    console.log(`    name: "${building.name}",`);
    console.log(`    position: [${building.position[0].toFixed(6)}, ${building.position[1].toFixed(6)}],`);
    console.log(`    color: "${building.color}"`);
    const comma = index < buildings.length - 1 ? "," : "";
    console.log(`  }${comma}`);
  });
  
  console.log("];");
  console.log("=====================================");
  console.log(`📊 Total Buildings: ${buildings.length}`);
  console.log("📋 Copy the array above to save all building positions!");
  
  return buildings;
}

// Print single building position
export function printBuildingPosition(buildings, index) {
  const building = buildings[index];
  console.log(`📍 BUILDING ${building.id} POSITION:`);
  console.log("=====================================");
  console.log(`Name: "${building.name}"`);
  console.log(`Position: [${building.position[0].toFixed(6)}, ${building.position[1].toFixed(6)}]`);
  console.log(`Longitude: ${building.position[0].toFixed(6)}`);
  console.log(`Latitude: ${building.position[1].toFixed(6)}`);
  console.log(`Color: ${building.color}`);
  console.log("=====================================");
}