// buildingVisibilityToggle.js - Toggle Building Icons Visibility

let buildingIconsVisible = true;
let buildingToggleButton = null;

// Create building visibility toggle button on the right side - UPDATED TO MATCH RESTAURANT BUTTON
export function createBuildingVisibilityToggle() {
  buildingToggleButton = document.createElement('div');
  buildingToggleButton.id = 'building-visibility-toggle';
  buildingToggleButton.style.cssText = `
    position: fixed;
    top: 55%;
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
  
  updateToggleButtonContent();
  
  // Add hover effects - matching restaurant button
  buildingToggleButton.addEventListener('mouseenter', () => {
    buildingToggleButton.style.transform = 'translateY(-50%) scale(1.05)';
    buildingToggleButton.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.4)';
    buildingToggleButton.style.background = 'linear-gradient(135deg, rgba(44, 90, 160, 0.95) 0%, rgba(66, 165, 245, 0.95) 100%)';
  });
  
  buildingToggleButton.addEventListener('mouseleave', () => {
    buildingToggleButton.style.transform = 'translateY(-50%) scale(1)';
    buildingToggleButton.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    buildingToggleButton.style.background = 'linear-gradient(135deg, rgba(31, 78, 121, 0.95) 0%, rgba(44, 90, 160, 0.95) 100%)';
  });
  
  // Add click handler
  buildingToggleButton.addEventListener('click', toggleBuildingIconsVisibility);
  
  document.body.appendChild(buildingToggleButton);
  console.log("👁️ Building visibility toggle created with consistent sizing");
  
  return buildingToggleButton;
}

// Update toggle button content based on current state - UPDATED STYLING
function updateToggleButtonContent() {
  if (!buildingToggleButton) {return;}
  
  buildingToggleButton.innerHTML = `
    <div style="font-size: 16px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${buildingIconsVisible ? '👁️' : '🚫'}</div>
    <div style="color: white; text-align: center;">
      <div style="font-size: 11px; font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
        Icons
      </div>
      <div style="font-size: 9px; opacity: 0.9; text-shadow: 0 1px 2px rgba(0,0,0,0.5);">
        ${buildingIconsVisible ? 'Visible' : 'Hidden'}
      </div>
    </div>
  `;
}

// Toggle building icons visibility
export function toggleBuildingIconsVisibility() {
  buildingIconsVisible = !buildingIconsVisible;
  
  console.log(`👁️ Building icons ${buildingIconsVisible ? 'shown' : 'hidden'}`);
  
  // Get all building entities and toggle their visibility
  const viewer = window.viewer;
  if (viewer && viewer.entities) {
    viewer.entities.values.forEach(entity => {
      // Check if this is a building icon (has buildingIndex property)
      if (entity.buildingIndex !== undefined) {
        entity.show = buildingIconsVisible;
      }
    });
  }
  
  // Also update the global building icons creation function to respect visibility state
  if (window.createBuildingIcons) {
    // Override the global function temporarily to prevent auto-showing
    const originalCreateBuildingIcons = window.createBuildingIcons;
    window.createBuildingIcons = () => {
      originalCreateBuildingIcons();
      // After icons are created, apply the current visibility state
      if (viewer && viewer.entities) {
        viewer.entities.values.forEach(entity => {
          if (entity.buildingIndex !== undefined) {
            entity.show = buildingIconsVisible;
          }
        });
      }
    };
  }
  
  // Update toggle button appearance
  updateToggleButtonContent();
  
  // Show feedback
  showBuildingVisibilityFeedback(buildingIconsVisible);
}

// Show visual feedback when building visibility is toggled
function showBuildingVisibilityFeedback(isVisible) {
  // Remove existing feedback
  const existingFeedback = document.getElementById('building-visibility-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  // Create feedback element
  const feedback = document.createElement('div');
  feedback.id = 'building-visibility-feedback';
  feedback.style.cssText = `
    position: fixed;
    top: 60px;
    right: 20px;
    background: #1F4E79;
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
  feedback.textContent = `👁️ Building icons ${isVisible ? 'shown' : 'hidden'}`;
  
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
  }, 2500);
}

// Get current visibility state
export function getBuildingIconsVisible() {
  return buildingIconsVisible;
}

// Set visibility state (for external control)
export function setBuildingIconsVisible(visible) {
  if (buildingIconsVisible !== visible) {
    toggleBuildingIconsVisibility();
  }
}

// Function to apply visibility state to existing building entities
export function applyBuildingVisibilityState() {
  const viewer = window.viewer;
  if (viewer && viewer.entities) {
    viewer.entities.values.forEach(entity => {
      if (entity.buildingIndex !== undefined) {
        entity.show = buildingIconsVisible;
      }
    });
  }
}

// Keyboard shortcut - V key to toggle
export function setupBuildingVisibilityKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyV') {
      e.preventDefault();
      toggleBuildingIconsVisibility();
      
      // Highlight the toggle button briefly
      if (buildingToggleButton) {
        buildingToggleButton.style.background = 'linear-gradient(135deg, rgba(255, 215, 0, 0.95), rgba(255, 193, 7, 0.95))';
        setTimeout(() => {
          buildingToggleButton.style.background = 'linear-gradient(135deg, rgba(31, 78, 121, 0.95), rgba(44, 90, 160, 0.95))';
        }, 200);
      }
      
      console.log('👁️ V key pressed - toggled building visibility');
    }
  });
  
  console.log('⌨️ Building visibility keyboard shortcut (V key) setup');
}