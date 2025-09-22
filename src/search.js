// search.js - Building Search Functionality with Glassmorphism UI

import { dcuBuildings, DEFAULTS } from './config.js';
import { startBuildingOrbitSequence } from './camera.js';

let isSearchBarVisible = false;

// Create search bar with glassmorphism styling
export function createSearchBar() {
  const searchContainer = document.createElement('div');
  searchContainer.id = 'search-container';
  searchContainer.style.cssText = `
    position: fixed;
    top: 90px;
    left: 20px;
    width: 380px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 16px;
    padding: 15px;
    z-index: 99997;
    font-family: 'Arial', sans-serif;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    color: white;
    pointer-events: auto;
    display: none;
    transition: all 0.3s ease-in-out;
  `;
  
  searchContainer.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <div style="color: white; font-weight: bold; font-size: 16px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">🔍 Building Search</div>
      <button onclick="toggleSearchBar()" style="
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
    <div style="position: relative; margin-bottom: 12px;">
      <input type="text" id="building-search" placeholder="Search buildings by number or name..." autocomplete="off" style="
        width: 100%;
        padding: 12px 40px 12px 15px;
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 10px;
        font-size: 14px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #333;
        outline: none;
        box-sizing: border-box;
        pointer-events: auto;
        -webkit-user-select: text;
        -moz-user-select: text;
        -ms-user-select: text;
        user-select: text;
        transition: all 0.3s ease;
      " onfocus="this.style.background='rgba(255,255,255,0.95)'; this.style.borderColor='rgba(255,255,255,0.5)'" onblur="this.style.background='rgba(255,255,255,0.9)'; this.style.borderColor='rgba(255,255,255,0.3)'">
      <div style="
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: #666;
        font-size: 16px;
        pointer-events: none;
      ">🔍</div>
    </div>
    <div id="search-results" style="
      max-height: 300px;
      overflow-y: auto;
      background: rgba(255,255,255,0.95);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.3);
      border-radius: 12px;
      display: none;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      z-index: 100000;
      position: relative;
    "></div>
    <div id="all-buildings-list" style="
      max-height: 300px;
      overflow-y: auto;
      background: rgba(255,255,255,0.95);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.3);
      border-radius: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
      z-index: 100000;
      position: relative;
    ">
      <div style="
        padding: 12px; 
        background: rgba(245, 245, 245, 0.9); 
        backdrop-filter: blur(10px);
        font-weight: bold; 
        color: #333; 
        border-radius: 12px 12px 0 0;
        text-shadow: 0 1px 2px rgba(255,255,255,0.8);
      ">
        All Buildings (Click to select)
      </div>
      ${dcuBuildings.map(building => `
        <div onclick="window.selectBuildingFromSearch(${building.id})" style="
          padding: 12px;
          border-bottom: 1px solid rgba(238, 238, 238, 0.5);
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          pointer-events: auto;
          backdrop-filter: blur(5px);
        " onmouseover="this.style.backgroundColor='rgba(240, 248, 255, 0.8)'; this.style.transform='translateX(2px)'" onmouseout="this.style.backgroundColor='transparent'; this.style.transform='translateX(0px)'">
          <div style="
            width: 30px;
            height: 30px;
            background: ${building.id === DEFAULTS.CURRENT_POSITION ? 'rgba(39, 174, 96, 0.9)' : building.color};
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.3);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            margin-right: 12px;
            font-size: 12px;
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
            ${building.id === DEFAULTS.CURRENT_POSITION ? 'box-shadow: 0 0 10px rgba(39, 174, 96, 0.5);' : 'box-shadow: 0 2px 8px rgba(0,0,0,0.2);'}
          ">${building.id}</div>
          <div>
            <div style="font-weight: bold; color: #333; font-size: 14px; text-shadow: 0 1px 2px rgba(255,255,255,0.8);">
              Building ${building.id} ${building.id === DEFAULTS.CURRENT_POSITION ? '📍' : ''}
            </div>
            <div style="color: #666; font-size: 12px; line-height: 1.3; text-shadow: 0 1px 2px rgba(255,255,255,0.8);">${building.name}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  
  document.body.appendChild(searchContainer);
  
  setTimeout(() => {
    setupSearchFunctionality();
  }, 100);
  
  return searchContainer;
}

// Create search toggle button with glassmorphism styling
export function createSearchToggleButton() {
  const toggleButton = document.createElement('button');
  toggleButton.id = 'search-toggle-btn';
  toggleButton.innerHTML = '🔍';
  toggleButton.style.cssText = `
    position: fixed;
    top: 90px;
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
    z-index: 99996;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    transition: all 0.3s ease;
    text-shadow: 0 2px 4px rgba(0,0,0,0.3);
  `;
  
  toggleButton.addEventListener('click', toggleSearchBar);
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
  return toggleButton;
}

// Toggle search bar visibility
export function toggleSearchBar() {
  const searchContainer = document.getElementById('search-container');
  const toggleButton = document.getElementById('search-toggle-btn');
  
  isSearchBarVisible = !isSearchBarVisible;
  
  if (isSearchBarVisible) {
    searchContainer.style.display = 'block';
    toggleButton.style.display = 'none';
    setTimeout(() => {
      const searchInput = document.getElementById('building-search');
      if (searchInput) {searchInput.focus();}
    }, 100);
  } else {
    searchContainer.style.display = 'none';
    toggleButton.style.display = 'block';
  }
}

// Setup search functionality with improved event handling
function setupSearchFunctionality() {
  const searchInput = document.getElementById('building-search');
  const searchResults = document.getElementById('search-results');
  const allBuildingsList = document.getElementById('all-buildings-list');
  
  if (!searchInput) {
    console.error("Search input not found!");
    return;
  }
  
  console.log("🔍 Setting up search functionality...");
  
  searchInput.focus();
  
  searchInput.addEventListener('mousedown', function(e) {
    e.stopPropagation();
  });
  
  searchInput.addEventListener('click', function(e) {
    e.stopPropagation();
    this.focus();
  });
  
  searchInput.addEventListener('keydown', function(e) {
    e.stopPropagation();
  });
  
  searchInput.addEventListener('keyup', function(e) {
    e.stopPropagation();
  });
  
  searchInput.addEventListener('input', function(e) {
    e.stopPropagation();
    const query = e.target.value.toLowerCase().trim();
    
    console.log("🔍 Search query:", query);
    
    if (query.length === 0) {
      searchResults.style.display = 'none';
      allBuildingsList.style.display = 'block';
      return;
    }
    
    const filteredBuildings = dcuBuildings.filter(building => {
      return building.id.toString().includes(query) || 
             building.name.toLowerCase().includes(query);
    });
    
    console.log("🔍 Filtered buildings:", filteredBuildings.length);
    
    if (filteredBuildings.length > 0) {
      searchResults.innerHTML = `
        <div style="
          padding: 12px; 
          background: rgba(245, 245, 245, 0.9); 
          backdrop-filter: blur(10px);
          font-weight: bold; 
          color: #333;
          border-radius: 12px 12px 0 0;
          text-shadow: 0 1px 2px rgba(255,255,255,0.8);
        ">
          Search Results (${filteredBuildings.length})
        </div>
      ${  filteredBuildings.map(building => `
        <div onclick="window.selectBuildingFromSearch(${building.id})" style="
          padding: 12px;
          border-bottom: 1px solid rgba(238, 238, 238, 0.5);
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          pointer-events: auto;
          backdrop-filter: blur(5px);
        " onmouseover="this.style.backgroundColor='rgba(240, 248, 255, 0.8)'; this.style.transform='translateX(2px)'" onmouseout="this.style.backgroundColor='transparent'; this.style.transform='translateX(0px)'">
          <div style="
            width: 30px;
            height: 30px;
            background: ${building.id === DEFAULTS.CURRENT_POSITION ? 'rgba(39, 174, 96, 0.9)' : building.color};
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.3);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            margin-right: 12px;
            font-size: 12px;
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
            ${building.id === DEFAULTS.CURRENT_POSITION ? 'box-shadow: 0 0 10px rgba(39, 174, 96, 0.5);' : 'box-shadow: 0 2px 8px rgba(0,0,0,0.2);'}
          ">${building.id}</div>
          <div>
            <div style="font-weight: bold; color: #333; font-size: 14px; text-shadow: 0 1px 2px rgba(255,255,255,0.8);">
              Building ${building.id} ${building.id === DEFAULTS.CURRENT_POSITION ? '📍' : ''}
            </div>
            <div style="color: #666; font-size: 12px; line-height: 1.3; text-shadow: 0 1px 2px rgba(255,255,255,0.8);">${building.name}</div>
          </div>
        </div>
      `).join('')}`;
      searchResults.style.display = 'block';
      allBuildingsList.style.display = 'none';
    } else {
      searchResults.innerHTML = `
        <div style="
          padding: 12px; 
          background: rgba(245, 245, 245, 0.9); 
          backdrop-filter: blur(10px);
          font-weight: bold; 
          color: #333;
          border-radius: 12px 12px 0 0;
          text-shadow: 0 1px 2px rgba(255,255,255,0.8);
        ">
          Search Results
        </div>
        <div style="
          padding: 12px; 
          color: #666; 
          text-align: center;
          text-shadow: 0 1px 2px rgba(255,255,255,0.8);
        ">No buildings found for "${query}"</div>
      `;
      searchResults.style.display = 'block';
      allBuildingsList.style.display = 'none';
    }
  });
  
  document.getElementById('search-container').addEventListener('click', function(e) {
    e.stopPropagation();
  });
  
  console.log("✅ Search functionality setup complete!");
}

// SIMPLIFIED: Select building from search - this will be called by the global function
export function selectBuildingFromSearchInternal(buildingId) {
  const building = dcuBuildings.find(b => b.id === buildingId);
  if (!building) {return;}
  
  console.log(`🎯 Selected building ${building.id} from search: "${building.name}"`);
  
  // Clear search results and input
  const searchResults = document.getElementById('search-results');
  const searchInput = document.getElementById('building-search');
  const allBuildingsList = document.getElementById('all-buildings-list');
  
  if (searchResults) {searchResults.style.display = 'none';}
  if (searchInput) {searchInput.value = '';}
  if (allBuildingsList) {allBuildingsList.style.display = 'block';}
  
  // Get the viewer from window
  const viewer = window.viewer;
  if (!viewer) {
    console.error('Viewer not found on window object');
    return;
  }
  
  // Get the required functions from window
  const showBuildingInfo = window.showBuildingInfo;
  const createBuildingIcons = window.createBuildingIcons;
  
  // Show building info if function is available
  if (showBuildingInfo) {
    showBuildingInfo(building);
  }
  
  // Update building icons if function is available
  if (createBuildingIcons) {
    createBuildingIcons();
  }
  
  // ZOOM TO BUILDING - This is the key part!
  startBuildingOrbitSequence(viewer, building);
  
  console.log(`🎯 Zoomed to Building ${building.id}: ${building.name}`);
}

// Get search state
export function getIsSearchBarVisible() {
  return isSearchBarVisible;
}