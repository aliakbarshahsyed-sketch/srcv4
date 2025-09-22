// roomFinder.js - Room Finder UI and Logic with Glassmorphism UI

import { dcuBuildings } from './config.js';
import { zoomToBuilding } from './camera.js';

let isRoomFinderVisible = false;

// Building codes mapping (converted from Python)
const buildingCodes = {
  // One-letter codes
  "W": "Accommodation Reception",
  "A": "Albert College",
  "D": "Bea Orpen Building",
  "P": "Centre for Talented Youth (CTYI)",
  "Q": "DCU Business School",
  "E": "Estates Office",
  "U": "Gym, Pool and Sports Complex",
  "J": "Hamilton Building",
  "H": "Healthy Living Centre / Alice Reeves Building",
  "C": "Henry Grattan Building (The Street)",
  "B": "International Academy",
  "Y": "John and Aileen O'Reilly Library",
  "X": "Lonsdale Building",
  "N": "Marconi Building",
  "L": "McNulty Building",
  "S": "Stokes Building",
  "T": "Terence Larkin Theatre",
  // Two-letter codes
  "QA": "Mac Cormac Building",
  "CA": "Digital Technology Solutions",
  "GA": "Life Sciences / Nano Research Facility Building",
  "SA": "Stokes Extension",
  "KA": "Student Centre 'U' Building",
  "FT": "The Polaris Building"
};

// Parse room code to get building info (converted from Python function)
function getBuildingInfo(roomCode) {
  let code = null;
  let floorPart = null;
  
  // First, check for a two-letter code at the beginning of the string
  if (buildingCodes[roomCode.slice(0, 2).toUpperCase()]) {
    code = roomCode.slice(0, 2).toUpperCase();
    floorPart = roomCode.slice(2);
  }
  // If not found, check for a one-letter code
  else if (buildingCodes[roomCode.slice(0, 1).toUpperCase()]) {
    code = roomCode.slice(0, 1).toUpperCase();
    floorPart = roomCode.slice(1);
  }
  else {
    return {
      error: true,
      message: `Building code '${roomCode.slice(0, 2)}' or '${roomCode.slice(0, 1)}' not recognized.`
    };
  }
  
  // If there's no floor information after the code, return an error
  if (!floorPart) {
    return {
      error: true,
      message: `No floor information provided for building code '${code}'.`
    };
  }
  
  // Determine the floor from the first character of the floor_part
  const floorChar = floorPart[0].toUpperCase();
  let floor = "";
  
  if (floorChar === 'G') {
    floor = "Ground Floor";
  } else if (floorChar === 'B') {
    floor = "Basement";
  } else if (/\d/.test(floorChar)) {
    floor = `Floor ${floorChar}`;
  } else {
    return {
      error: true,
      message: `Invalid floor identifier '${floorChar}' in '${roomCode}'.`
    };
  }
  
  const buildingName = buildingCodes[code];
  
  return {
    error: false,
    roomCode: roomCode,
    buildingCode: code,
    buildingName: buildingName,
    floor: floor,
    floorNumber: floorChar === 'G' ? 0 : floorChar === 'B' ? -1 : parseInt(floorChar)
  };
}

// Create Room Finder UI with glassmorphism styling
export function createRoomFinderUI() {
  const roomFinderContainer = document.createElement('div');
  roomFinderContainer.id = 'room-finder-container';
  roomFinderContainer.style.cssText = `
    position: fixed;
    top: 20px;
    left: 420px;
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
  
  roomFinderContainer.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">🏢 Room Finder</h3>
      <button onclick="toggleRoomFinder()" style="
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
      <label for="room-number-input" style="display: block; margin-bottom: 8px; font-weight: bold; font-size: 14px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🔍 Enter Room Code:</label>
      <input type="text" id="room-number-input" placeholder="e.g., S127, QAB21, UG15..." style="
        width: 100%;
        padding: 12px;
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 10px;
        font-size: 14px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #333;
        outline: none;
        box-sizing: border-box;
        transition: all 0.3s ease;
      " onfocus="this.style.background='rgba(255,255,255,0.95)'; this.style.borderColor='rgba(255,255,255,0.5)'" onblur="this.style.background='rgba(255,255,255,0.9)'; this.style.borderColor='rgba(255,255,255,0.3)'">
    </div>
    
    <div style="margin-bottom: 15px;">
      <button id="find-room-btn" onclick="findRoom()" style="
        width: 100%;
        padding: 14px;
        background: rgba(230, 126, 34, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 12px;
        color: white;
        font-weight: bold;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(230, 126, 34, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " onmouseover="this.style.transform='translateY(-2px)'; this.style.background='rgba(230, 126, 34, 0.9)'" onmouseout="this.style.transform='translateY(0px)'; this.style.background='rgba(230, 126, 34, 0.8)'">
        🔍 Find Room
      </button>
    </div>
    
    <div id="room-result" style="
      background: rgba(255,255,255,0.1);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 14px;
      border-radius: 12px;
      display: none;
      margin-bottom: 10px;
    ">
      <div id="room-details"></div>
    </div>
    
    <div style="
      background: rgba(255,255,255,0.1); 
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 12px; 
      border-radius: 10px; 
      font-size: 12px; 
      opacity: 0.9;
    ">
      💡 <strong style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Tip:</strong> <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Enter a room code to find its building and floor information.</span><br>
      <strong style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Examples:</strong> <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">S127, QAB21, UG15, CA101</span>
    </div>
  `;
  
  document.body.appendChild(roomFinderContainer);
  
  // Add Enter key support for room input
  const roomInput = document.getElementById('room-number-input');
  roomInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      findRoom();
    }
  });
}

// Create Room Finder Toggle Button with glassmorphism styling
export function createRoomFinderToggle() {
  const toggleButton = document.createElement('button');
  toggleButton.id = 'room-finder-toggle';
  toggleButton.innerHTML = '🏢';
  toggleButton.style.cssText = `
    position: fixed;
    top: 20px;
    left: 420px;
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
  
  toggleButton.addEventListener('click', toggleRoomFinder);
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

// Toggle Room Finder visibility
export function toggleRoomFinder() {
  const roomFinderContainer = document.getElementById('room-finder-container');
  const toggleButton = document.getElementById('room-finder-toggle');
  
  isRoomFinderVisible = !isRoomFinderVisible;
  
  if (isRoomFinderVisible) {
    roomFinderContainer.style.display = 'block';
    toggleButton.style.display = 'none';
    setTimeout(() => {
      const roomInput = document.getElementById('room-number-input');
      if (roomInput) {roomInput.focus();}
    }, 100);
  } else {
    roomFinderContainer.style.display = 'none';
    toggleButton.style.display = 'block';
  }
}

// Find room function (updated to use building code parser)
export function findRoom(viewer, showBuildingInfo) {
  const roomInput = document.getElementById('room-number-input');
  const roomCode = roomInput.value.trim().toUpperCase();
  
  if (!roomCode) {
    alert('Please enter a room code!');
    return;
  }
  
  // Parse the room code using the building code logic
  const parsedRoom = getBuildingInfo(roomCode);
  
  if (parsedRoom.error) {
    displayRoomNotFound(roomCode, parsedRoom.message);
    return;
  }
  
  // Display the parsed room information
  displayRoomResult(parsedRoom);
  
  // Try to find the building in dcuBuildings and zoom to it
  // Match by building code or name
  const building = dcuBuildings.find(b => 
    b.id === parsedRoom.buildingCode || 
    b.name === parsedRoom.buildingName ||
    b.name.toLowerCase().includes(parsedRoom.buildingName.toLowerCase())
  );
  
  if (building && viewer && showBuildingInfo) {
    zoomToBuilding(viewer, building);
    showBuildingInfo(building);
    console.log(`🗺️ Zoomed to building: ${building.name}`);
  } else {
    console.log(`⚠️ Building not found in 3D map for: ${parsedRoom.buildingName}`);
  }
}

// Display room result with glassmorphism styling (updated for parsed room data)
function displayRoomResult(parsedRoom) {
  const roomResult = document.getElementById('room-result');
  const roomDetails = document.getElementById('room-details');
  
  roomDetails.innerHTML = `
    <div style="margin-bottom: 12px;">
      <div style="font-size: 16px; font-weight: bold; color: #fff; margin-bottom: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
        ✅ Room Found!
      </div>
    </div>
    
    <div style="
      background: rgba(255,255,255,0.1); 
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 12px; 
      border-radius: 8px; 
      margin-bottom: 10px;
    ">
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🚪 Room Code:</span>
        <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${parsedRoom.roomCode}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🏢 Building Code:</span>
        <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${parsedRoom.buildingCode}</span>
      </div>
      <div style="margin-bottom: 6px;">
        <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">🏛️ Building Name:</span>
        <div style="margin-top: 4px; font-size: 13px; line-height: 1.3; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${parsedRoom.buildingName}</div>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="font-weight: bold; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">📍 Floor:</span>
        <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">${parsedRoom.floor}</span>
      </div>
    </div>
    
    <div style="text-align: center; font-size: 12px; opacity: 0.8; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">
      🗺️ Searching for building location on map...
    </div>
  `;
  
  roomResult.style.display = 'block';
  
  console.log(`🏢 Room ${parsedRoom.roomCode} found in ${parsedRoom.buildingName} (${parsedRoom.buildingCode}) on ${parsedRoom.floor}`);
}

// Display room not found with glassmorphism styling (updated with custom error message)
function displayRoomNotFound(roomCode, errorMessage) {
  const roomResult = document.getElementById('room-result');
  const roomDetails = document.getElementById('room-details');
  
  roomDetails.innerHTML = `
    <div style="text-align: center;">
      <div style="font-size: 16px; font-weight: bold; color: #FFB6C1; margin-bottom: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
        ❌ Room Not Found
      </div>
      <div style="margin-bottom: 10px; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">
        <strong>Room Code:</strong> "${roomCode}"
      </div>
      <div style="
        background: rgba(255,255,255,0.1); 
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.2);
        padding: 10px; 
        border-radius: 6px; 
        margin-bottom: 10px; 
        font-size: 13px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      ">
        <strong>Error:</strong> ${errorMessage}
      </div>
      <div style="font-size: 12px; opacity: 0.8; line-height: 1.4; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">
        Please check the room code format.<br>
        <strong>Valid examples:</strong> S127, QAB21, UG15, CA101
      </div>
    </div>
  `;
  
  roomResult.style.display = 'block';
  
  console.log(`❌ Room ${roomCode} parsing failed: ${errorMessage}`);
}

// Get room finder state
export function getIsRoomFinderVisible() {
  return isRoomFinderVisible;
}