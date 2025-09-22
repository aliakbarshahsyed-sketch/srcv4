// keyboard.js - Complete Fixed Version with Car Parks and One-Way First Person

import { printAllBuildingPositions, printBuildingPosition } from './utils.js';
import { toggleDCUOrbit, setStokesCamera } from './camera.js';
import { toggleBuildingEditing, editBuildingName, getSelectedBuildingIndex, getIsEditingBuildings } from './buildingManager.js';
import { toggleBuildingFinder, getIsRoutePlannerVisible } from './routePlanner.js';
import { toggleRoomFinder, getIsRoomFinderVisible } from './roomFinder.js';
import { toggleSearchBar, getIsSearchBarVisible } from './search.js';
import { toggleBusStopsVisibility, getIsBusStopsVisible } from './busStopManager.js';
import { toggleCarParksVisibility, getIsCarParksVisible } from './carParkManager.js';
import { getOrbitState, getFirstPersonState } from './camera.js';
import { dcuBuildings } from './config.js';

// Track boundary visibility state
let boundaryVisible = true;
let boundaryEntity = null;

// Setup keyboard controls with car parks and one-way first person activation
export function setupKeyboardControls(viewer, updateInstructions, createBuildingIcons, boundary) {
  // Store boundary entity reference
  boundaryEntity = boundary;
  
  viewer.cesiumWidget.canvas.setAttribute('tabindex', '0');
  viewer.cesiumWidget.canvas.focus();
  
  viewer.cesiumWidget.canvas.addEventListener('click', () => viewer.cesiumWidget.canvas.focus());
  
  document.addEventListener("keydown", function (e) {
    viewer.cesiumWidget.canvas.focus();
    
    // Highlight the corresponding icon (if icon bar exists)
    if (e.code.startsWith('Key')) {
      highlightIconIfExists(e.code.replace('Key', ''));
    }
    
    if (e.code === "KeyB") {
      e.preventDefault();
      toggleBuildingEditing(viewer, updateInstructions);
      createBuildingIcons(viewer);
    } else if (e.code === "KeyQ") {
      e.preventDefault();
      if (!getIsEditingBuildings()) {toggleDCUOrbit(viewer, updateInstructions);}
    } else if (e.code === "KeyN") {
      e.preventDefault();
      const selectedIndex = getSelectedBuildingIndex();
      if (getIsEditingBuildings() && selectedIndex >= 0) {
        editBuildingName(selectedIndex, () => createBuildingIcons(viewer));
      }
    } else if (e.code === "KeyP") {
      e.preventDefault();
      const selectedIndex = getSelectedBuildingIndex();
      if (getIsEditingBuildings() && selectedIndex >= 0) {
        printBuildingPosition(dcuBuildings, selectedIndex);
      } else {
        // P key for car parks when not in editing mode
        console.log("🚗 P key detected - toggling car parks");
        toggleCarParksVisibility(viewer, updateInstructions);
      }
    } else if (e.code === "KeyA") {
      e.preventDefault();
      printAllBuildingPositions(dcuBuildings);
    } else if (e.code === "KeyR") {
      e.preventDefault();
      if (getOrbitState()) {toggleDCUOrbit(viewer, updateInstructions);}
      setStokesCamera(viewer);
      updateInstructions();
    } else if (e.code === "KeyM") {
      e.preventDefault();
      toggleBuildingFinder();
    } else if (e.code === "KeyS") {
      e.preventDefault();
      toggleSearchBar();
    } else if (e.code === "KeyF") {
      e.preventDefault();
      toggleRoomFinder();
    } else if (e.code === "KeyZ") {
      e.preventDefault();
      toggleCampusBoundary();
    } else if (e.code === "KeyH") {
      e.preventDefault();
      console.log("🔍 H key detected - activating first-person mode (one-way)");
      
      // Use the global activation function if available, otherwise call the activation directly
      if (window.activateFirstPersonMode) {
        window.activateFirstPersonMode(viewer);
      } else {
        activateFirstPersonModeKeyboard(viewer);
      }
    } else if (e.code === "KeyT") {
      e.preventDefault();
      console.log("🚌 T key detected - toggling bus stops");
      toggleBusStopsVisibility(viewer, updateInstructions);
    } else if (e.code === "Escape") {
      e.preventDefault();
      highlightIconIfExists('ESC');
      
      // ESC can exit first-person mode
      if (getFirstPersonState()) {
        console.log("🔍 ESC key detected - exiting first-person mode");
        import('./camera.js').then(({ toggleFirstPersonMode }) => {
          toggleFirstPersonMode(viewer); // This will exit first-person mode
        });
      }
      else if (getIsEditingBuildings()) {
        toggleBuildingEditing(viewer, updateInstructions);
        createBuildingIcons(viewer);
      }
      else if (getOrbitState()) {toggleDCUOrbit(viewer, updateInstructions);}
      else if (getIsRoutePlannerVisible()) {toggleBuildingFinder();}
      else if (getIsSearchBarVisible()) {toggleSearchBar();}
      else if (getIsRoomFinderVisible()) {toggleRoomFinder();}
      else if (getIsBusStopsVisible()) {toggleBusStopsVisibility(viewer, updateInstructions);}
      else if (getIsCarParksVisible()) {toggleCarParksVisibility(viewer, updateInstructions);}
    }
  }, false);
}

// Safe icon highlighting function
function highlightIconIfExists(key) {
  try {
    // Check if icon bar exists and has the highlight function
    const iconBar = document.getElementById('bottom-icon-bar');
    if (!iconBar) {return;}

    const icons = iconBar.querySelectorAll('.function-icon');
    icons.forEach(icon => {
      const keyDisplay = icon.querySelector('div:last-child')?.textContent;
      if (keyDisplay && keyDisplay.includes(key.toUpperCase())) {
        // Highlight effect
        icon.style.background = 'rgba(255, 255, 255, 0.4)';
        icon.style.transform = 'translateY(-3px) scale(1.1)';
        icon.style.boxShadow = '0 4px 15px rgba(255, 255, 255, 0.3)';
        
        // Remove highlight after 300ms
        setTimeout(() => {
          icon.style.background = 'transparent';
          icon.style.transform = 'translateY(0px) scale(1)';
          icon.style.boxShadow = 'none';
        }, 300);
      }
    });
  } catch (error) {
    // Silently fail if icon highlighting doesn't work
    console.debug("Icon highlighting not available:", error);
  }
}

// Keyboard-specific first-person activation
function activateFirstPersonModeKeyboard(viewer) {
  console.log("👁️ Activating first-person mode from keyboard (H key)");
  
  // Check if there's a walking animation active
  if (!viewer || !viewer.entities) {
    console.log("❌ No viewer or entities available for first-person mode");
    showKeyboardFirstPersonFeedback(false, "Create a walking route first!");
    return;
  }
  
  // Look for Cesium Man entity
  let cesiumManEntity = null;
  viewer.entities.values.forEach(entity => {
    if (entity.name === "Walking Person") {
      cesiumManEntity = entity;
    }
  });
  
  if (!cesiumManEntity) {
    console.log("❌ No walking person found - create a route first");
    showKeyboardFirstPersonFeedback(false, "Create route → Walk → Press H for first-person");
    return;
  }
  
  // Import and use the camera toggle function
  import('./camera.js').then(({ toggleFirstPersonMode }) => {
    const success = toggleFirstPersonMode(viewer);
    
    if (success) {
      console.log("✅ First-person mode activated! Use ESC to exit.");
      showKeyboardFirstPersonFeedback(true, "First-Person Active! Press ESC to exit");
    } else {
      console.log("❌ Failed to activate first-person mode");
      showKeyboardFirstPersonFeedback(false, "Start walking animation first");
    }
  });
}

// Keyboard-specific first-person feedback
function showKeyboardFirstPersonFeedback(isActive, message) {
  // Remove existing feedback
  const existingFeedback = document.getElementById('keyboard-first-person-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  // Create feedback element
  const feedback = document.createElement('div');
  feedback.id = 'keyboard-first-person-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '120px';
  feedback.style.right = '20px';
  feedback.style.background = isActive ? 
    'linear-gradient(135deg, rgba(255, 165, 0, 0.95), rgba(255, 140, 0, 0.95))' : 
    'linear-gradient(135deg, rgba(220, 53, 69, 0.95), rgba(108, 117, 125, 0.95))';
  feedback.style.color = 'white';
  feedback.style.padding = '12px 16px';
  feedback.style.borderRadius = '8px';
  feedback.style.fontSize = '13px';
  feedback.style.fontWeight = 'bold';
  feedback.style.zIndex = '10000';
  feedback.style.transition = 'all 0.3s ease';
  feedback.style.transform = 'translateX(100%)';
  feedback.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
  feedback.style.border = `2px solid ${isActive ? '#ff8c00' : '#dc3545'}`;
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 16px;">${isActive ? '⌨️👁️' : '⌨️❌'}</span>
      <div>
        <div style="font-size: 13px;">${message}</div>
        <div style="font-size: 10px; opacity: 0.9; margin-top: 2px;">
          ${isActive ? 'H key activated • ESC to exit' : 'H key requires walking animation'}
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(feedback);
  
  // Animate in
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);
  
  // Auto-remove
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 3500);
}

// Toggle campus boundary visibility
function toggleCampusBoundary() {
  if (boundaryEntity) {
    boundaryVisible = !boundaryVisible;
    boundaryEntity.show = boundaryVisible;
    
    console.log(boundaryVisible ? 
      "🟢 Campus boundary shown" : 
      "🔴 Campus boundary hidden"
    );
    
    // Show visual feedback
    showBoundaryToggleFeedback(boundaryVisible);
  }
}

// Show visual feedback when boundary is toggled
function showBoundaryToggleFeedback(isVisible) {
  // Remove existing feedback if any
  const existingFeedback = document.getElementById('boundary-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  // Create feedback element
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
      <span>Campus Boundary ${isVisible ? 'Shown' : 'Hidden'}</span>
    </div>
  `;
  
  document.body.appendChild(feedback);
  
  // Animate in
  setTimeout(() => {
    feedback.style.transform = 'translateX(0)';
  }, 10);
  
  // Auto-remove after 2 seconds
  setTimeout(() => {
    feedback.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.remove();
      }
    }, 300);
  }, 2000);
}