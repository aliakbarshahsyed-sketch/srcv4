// restaurantManager.js - DCU Main Restaurant Management System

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
// Note: createRestaurantIcon is defined in this file as createRestaurantIconImage
import { startBuildingOrbitSequence } from './camera.js';
import { setDestinationAndPlan } from './routePlanner.js';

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

// Restaurant state
let restaurantEntity = null;
let isRestaurantHighlighted = false;
let restaurantClickHandler = null;
let isRestaurantVisible = false; // NEW: Track restaurant visibility

// Create restaurant icon on map - only when visible
export function createRestaurantIcon(viewer) {
  // Remove existing restaurant entity
  if (restaurantEntity) {
    viewer.entities.remove(restaurantEntity);
    restaurantEntity = null;
  }

  // Only create the icon if restaurant should be visible
  if (!isRestaurantVisible) {
    console.log("🍽️ Restaurant icon hidden");
    return null;
  }

  const restaurant = dcuMainRestaurant;
  
  restaurantEntity = viewer.entities.add({
    name: restaurant.name,
    position: Cartesian3.fromDegrees(restaurant.position[0], restaurant.position[1], 25),
    billboard: {
      image: createRestaurantIconImage(restaurant.id, restaurant.color, isRestaurantHighlighted),
      width: isRestaurantHighlighted ? 90 : 75,
      height: isRestaurantHighlighted ? 90 : 75,
      heightReference: HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      verticalOrigin: VerticalOrigin.BOTTOM,
    },
    label: {
      text: "🍽️ Main Restaurant",
      font: "14pt Arial Bold",
      fillColor: Color.WHITE,
      outlineColor: Color.fromCssColorString("#FF6B35"),
      outlineWidth: 3,
      style: LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cartesian2(0, -100),
      heightReference: HeightReference.CLAMP_TO_GROUND,
      show: isRestaurantHighlighted,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    }
  });
  
  restaurantEntity.restaurantData = restaurant;
  
  console.log(`🍽️ Restaurant icon created for: ${restaurant.name}`);
  return restaurantEntity;
}

// Create restaurant icon image
function createRestaurantIconImage(restaurantId, color, isHighlighted) {
  const canvas = document.createElement('canvas');
  canvas.width = isHighlighted ? 90 : 75;
  canvas.height = isHighlighted ? 90 : 75;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = isHighlighted ? 40 : 32;
  
  // Draw restaurant background
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  
  // Draw border
  ctx.strokeStyle = isHighlighted ? '#FFD700' : '#FFFFFF';
  ctx.lineWidth = isHighlighted ? 5 : 3;
  ctx.stroke();
  
  // Add highlight glow effect
  if (isHighlighted) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, 2 * Math.PI);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // Draw restaurant emoji/icon
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${isHighlighted ? '36px' : '30px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍽️', centerX, centerY - 2);
  
  // Draw small ID number at bottom
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${isHighlighted ? '12px' : '10px'} Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(restaurantId.toString(), centerX, centerY + (isHighlighted ? 25 : 22));
  
  return canvas.toDataURL();
}

// Setup restaurant click handler - only when visible
export function setupRestaurantClickHandler(viewer, showRestaurantInfo, updateInstructions) {
  if (restaurantClickHandler) {
    restaurantClickHandler.destroy();
  }

  restaurantClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  restaurantClickHandler.setInputAction(function(event) {
    // Only handle clicks if restaurant is visible
    if (!isRestaurantVisible) {return;}

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.restaurantData)) {
      const restaurant = pickedObject.id.restaurantData;
      
      isRestaurantHighlighted = true;
      showRestaurantInfo(restaurant);
      createRestaurantIcon(viewer);
      
      // Zoom to restaurant
      startBuildingOrbitSequence(viewer, restaurant);
      
      console.log(`🍽️ Restaurant Selected: "${restaurant.name}"`);
      
      updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return restaurantClickHandler;
}

// Create restaurant button on the right side beneath building visibility toggle - UPDATED WITH BLUE STYLING
export function createRestaurantButton() {
  const restaurantButton = document.createElement('div');
  restaurantButton.id = 'restaurant-button';
  restaurantButton.style.cssText = `
    position: fixed;
    top: 65%;
    right: 20px;
    transform: translateY(-50%);
    background: linear-gradient(135deg, rgba(31, 78, 121, 0.95) 0%, rgba(44, 90, 160, 0.95) 100%);
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 8px;
    padding: 8px 12px;
    z-index: 99998;
    font-family: Arial, sans-serif;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    cursor: pointer;
    transition: all 0.3s ease;
    user-select: none;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 80px;
    justify-content: center;
  `;
  
  restaurantButton.innerHTML = `
    <div style="font-size: 16px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🍽️</div>
    <div style="color: white; text-align: center;">
      <div style="font-size: 11px; font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
        Restaurant
      </div>
      <div style="font-size: 9px; opacity: 0.9; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
        Menu & Info
      </div>
    </div>
  `;
  
  // Add hover effects - UPDATED TO BLUE
  restaurantButton.addEventListener('mouseenter', () => {
    restaurantButton.style.transform = 'translateY(-50%) scale(1.05)';
    restaurantButton.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.4)';
    restaurantButton.style.background = 'linear-gradient(135deg, rgba(44, 90, 160, 0.95) 0%, rgba(66, 165, 245, 0.95) 100%)';
  });
  
  restaurantButton.addEventListener('mouseleave', () => {
    restaurantButton.style.transform = 'translateY(-50%) scale(1)';
    restaurantButton.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    restaurantButton.style.background = 'linear-gradient(135deg, rgba(31, 78, 121, 0.95) 0%, rgba(44, 90, 160, 0.95) 100%)';
  });
  
  // Add click handler
  restaurantButton.addEventListener('click', () => {
    handleRestaurantButtonClick();
  });
  
  document.body.appendChild(restaurantButton);
  console.log("🍽️ Restaurant button created with blue styling to match building visibility toggle");
  
  return restaurantButton;
}

// Handle restaurant button click
function handleRestaurantButtonClick() {
  console.log("🍽️ Restaurant button clicked!");
  
  const viewer = window.viewer;
  if (!viewer) {
    console.error('Viewer not found');
    return;
  }
  
  // Toggle restaurant visibility
  isRestaurantVisible = true;
  isRestaurantHighlighted = true;
  
  // Create/show the restaurant icon on map
  createRestaurantIcon(viewer);
  
  // Show restaurant info
  showRestaurantInfo(dcuMainRestaurant);
  
  // Zoom to restaurant
  startBuildingOrbitSequence(viewer, dcuMainRestaurant);
  
  // Provide visual feedback
  showRestaurantActionFeedback();
  
  console.log(`🍽️ Restaurant shown and highlighted: ${dcuMainRestaurant.name}`);
}

// Show restaurant information in UI
export function showRestaurantInfo(restaurant) {
  let infoBox = document.getElementById('restaurant-info-box');
  if (!infoBox) {
    infoBox = createRestaurantInfoBox();
  }
  
  const detailsDiv = document.getElementById('restaurant-details');
  
  // Get current day for opening hours
  const today = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const currentDay = dayNames[today.getDay()];
  const currentHours = restaurant.openingHours[currentDay];
  
  detailsDiv.innerHTML = `
    <div style="text-align: center; margin-bottom: 20px;">
      <div style="
        width: 80px;
        height: 80px;
        background: ${restaurant.color};
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 36px;
        margin: 0 auto 15px auto;
        border: 4px solid white;
        box-shadow: 0 6px 15px rgba(0,0,0,0.3);
      ">🍽️</div>
      <div style="font-size: 20px; font-weight: bold; margin-bottom: 8px; color: white;">
        ${restaurant.name.split(' - ')[1] || restaurant.name}
      </div>
      <div style="font-size: 14px; opacity: 0.9; color: white;">
        ${restaurant.type}
      </div>
    </div>
    
    <div style="background: rgba(255,255,255,0.15); padding: 15px; border-radius: 10px; margin-bottom: 20px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
        <span style="font-weight: bold; color: white;">⏰ Today's Hours:</span>
        <span style="color: #4CAF50; font-weight: bold; background: rgba(76, 175, 80, 0.2); padding: 4px 8px; border-radius: 4px;">
          ${currentHours}
        </span>
      </div>
      
      <div style="margin-bottom: 20px;">
        <div style="font-weight: bold; margin-bottom: 10px; color: white;">🍎 What We Offer</div>
        ${restaurant.features.map(feature => `
          <div style="
            background: rgba(255,255,255,0.1);
            padding: 8px 12px;
            border-radius: 6px;
            margin-bottom: 6px;
            font-size: 13px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: white;
          ">
            <span style="color: #4CAF50;">✓</span>
            <span>${feature}</span>
          </div>
        `).join('')}
      </div>
      
      <div style="display: flex; gap: 10px; margin-bottom: 15px;">
        <button onclick="openTodaysMenu()" style="
          flex: 1;
          padding: 12px;
          background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-weight: bold;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3);
        " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0px)'">
          📱 Today's Menu
        </button>
        
        <button onclick="getRestaurantDirections()" style="
          flex: 1;
          padding: 12px;
          background: linear-gradient(135deg, #2196F3 0%, #42A5F5 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-weight: bold;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(33, 150, 243, 0.3);
        " onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform='translateY(0px)'">
          🚶‍♂️ Directions
        </button>
      </div>
    </div>
    
    <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; font-size: 12px; opacity: 0.9; color: white;">
      💡 <strong>Tip:</strong> Click "Today's Menu" to see fresh daily offerings and special deals. Get directions for the quickest route to delicious food!
    </div>
  `;
  
  infoBox.style.display = 'block';
  
  console.log(`🍽️ Restaurant info displayed for: ${restaurant.name}`);
}

// Create restaurant info box
function createRestaurantInfoBox() {
  const infoBox = document.createElement('div');
  infoBox.id = 'restaurant-info-box';
  infoBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 85vh;
    background: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%);
    border: 3px solid #fff;
    border-radius: 15px;
    padding: 25px;
    z-index: 99999;
    font-family: Arial, sans-serif;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(15px);
    color: white;
    display: none;
    overflow-y: auto;
  `;
  
  infoBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h3 style="margin: 0; color: #fff; font-size: 20px; font-weight: bold;">🍽️ DCU Main Restaurant</h3>
      <button onclick="hideRestaurantInfo()" style="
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
    
    <div id="restaurant-details">
      <!-- Restaurant details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(infoBox);
  return infoBox;
}

// Open today's menu
export function openTodaysMenu() {
  const menuUrl = dcuMainRestaurant.menuUrl;
  
  console.log(`🍽️ Opening today's menu: ${menuUrl}`);
  
  // Show loading feedback
  showMenuLoadingFeedback();
  
  // Open the menu URL in a new tab
  window.open(menuUrl, '_blank', 'noopener,noreferrer');
  
  // Show success feedback after a short delay
  setTimeout(() => {
    showMenuOpenedFeedback();
  }, 1000);
}

// Get directions to restaurant
export function getRestaurantDirections() {
  console.log("🚶‍♂️ Getting directions to restaurant...");
  
  // Use the existing route planner functionality
  if (window.setDestinationAndPlan) {
    window.setDestinationAndPlan(dcuMainRestaurant.id);
    
    showDirectionsFeedback();
    
    // Hide restaurant info after getting directions
    setTimeout(() => {
      hideRestaurantInfo();
    }, 1500);
  } else {
    console.error('Route planning function not available');
    showNotification('Route planning temporarily unavailable', 'error');
  }
}

// Hide restaurant information
export function hideRestaurantInfo() {
  const infoBox = document.getElementById('restaurant-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  
  // Hide restaurant icon when info is closed
  isRestaurantVisible = false;
  isRestaurantHighlighted = false;
  
  const viewer = window.viewer;
  if (viewer && restaurantEntity) {
    // Completely remove the restaurant entity from map
    viewer.entities.remove(restaurantEntity);
    restaurantEntity = null;
    console.log("🍽️ Restaurant entity removed from map");
  }
  
  console.log("🍽️ Restaurant info hidden and icon removed from map");
}

// Show various feedback messages
function showRestaurantActionFeedback() {
  showFeedback('🍽️ Restaurant highlighted on map!', '#1F4E79', 'top: 60px; right: 20px;');
}

function showMenuLoadingFeedback() {
  showFeedback('📱 Opening today\'s menu...', '#4CAF50', 'top: 100px; right: 20px;');
}

function showMenuOpenedFeedback() {
  showFeedback('✅ Menu opened in new tab!', '#4CAF50', 'top: 100px; right: 20px;');
}

function showDirectionsFeedback() {
  showFeedback('🚶‍♂️ Directions to restaurant loaded!', '#2196F3', 'top: 140px; right: 20px;');
}

// Generic feedback function
function showFeedback(message, color, position) {
  const existingFeedback = document.getElementById('restaurant-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'restaurant-feedback';
  feedback.style.cssText = `
    position: fixed;
    ${position}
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
    border: 2px solid rgba(255,255,255,0.3);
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
  }, 3000);
}

// Cleanup function
export function cleanupRestaurant(viewer) {
  if (restaurantClickHandler) {
    restaurantClickHandler.destroy();
    restaurantClickHandler = null;
  }
  
  if (restaurantEntity) {
    viewer.entities.remove(restaurantEntity);
    restaurantEntity = null;
  }
  
  // Reset all restaurant states
  isRestaurantVisible = false;
  isRestaurantHighlighted = false;
  
  hideRestaurantInfo();
}

// Toggle restaurant visibility (for external control)
export function toggleRestaurantVisibility(viewer) {
  if (isRestaurantVisible) {
    // Hide restaurant
    hideRestaurantInfo();
  } else {
    // Show restaurant
    handleRestaurantButtonClick();
  }
}

// Force hide restaurant (for cleanup/reset)
export function forceHideRestaurant(viewer) {
  isRestaurantVisible = false;
  isRestaurantHighlighted = false;
  
  if (restaurantEntity && viewer) {
    viewer.entities.remove(restaurantEntity);
    restaurantEntity = null;
  }
  
  const infoBox = document.getElementById('restaurant-info-box');
  if (infoBox) {
    infoBox.style.display = 'none';
  }
  
  console.log("🍽️ Restaurant forcefully hidden");
}

// Get restaurant state
export function getIsRestaurantHighlighted() {
  return isRestaurantHighlighted;
}

export function getIsRestaurantVisible() {
  return isRestaurantVisible;
}

// Make functions globally available for HTML onclick handlers
window.openTodaysMenu = openTodaysMenu;
window.getRestaurantDirections = getRestaurantDirections;
window.hideRestaurantInfo = hideRestaurantInfo;