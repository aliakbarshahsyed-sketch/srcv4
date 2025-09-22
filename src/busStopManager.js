// busStopManager.js - Bus Stop Management with Real-time Schedule and Glassmorphism UI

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
import { createBusStopIcon } from './utils.js';
import { dcuBusStops } from './config.js';
import { startBuildingOrbitSequence } from './camera.js';

// Bus stop state
let busStopEntities = [];
let selectedBusStopIndex = -1;
let isBusStopsVisible = false;
let busStopClickHandler = null;

// Create bus stop icons
export function createBusStopIcons(viewer) {
  // Remove existing bus stop entities
  busStopEntities.forEach(entity => viewer.entities.remove(entity));
  busStopEntities = [];

  if (!isBusStopsVisible) {
    console.log("Bus stops are hidden");
    return;
  }

  dcuBusStops.forEach((busStop, index) => {
    const isSelected = selectedBusStopIndex === index;
    
    const entity = viewer.entities.add({
      name: busStop.name,
      position: Cartesian3.fromDegrees(busStop.position[0], busStop.position[1], 20),
      billboard: {
        image: createBusStopIcon(busStop.id, busStop.color, isSelected),
        width: isSelected ? 70 : 60,
        height: isSelected ? 70 : 60,
        heightReference: HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        verticalOrigin: VerticalOrigin.BOTTOM,
      },
      label: {
        text: busStop.name,
        font: "12pt Arial Bold",
        fillColor: Color.WHITE,
        outlineColor: Color.fromCssColorString("#2E7D32"),
        outlineWidth: 2,
        style: LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cartesian2(0, -80),
        heightReference: HeightReference.CLAMP_TO_GROUND,
        show: isSelected
      }
    });
    
    entity.busStopIndex = index;
    busStopEntities.push(entity);
  });
  
  console.log(`Created ${busStopEntities.length} bus stop icons`);
}

// Setup bus stop click handler
export function setupBusStopClickHandler(viewer, showBusStopSchedule, updateInstructions) {
  if (busStopClickHandler) {
    busStopClickHandler.destroy();
  }

  busStopClickHandler = new ScreenSpaceEventHandler(viewer.scene.canvas);
  
  busStopClickHandler.setInputAction(function(event) {
    if (!isBusStopsVisible) {return;}

    const pickedObject = viewer.scene.pick(event.position);
    
    if (defined(pickedObject) && defined(pickedObject.id) && defined(pickedObject.id.busStopIndex)) {
      const clickedIndex = pickedObject.id.busStopIndex;
      const busStop = dcuBusStops[clickedIndex];
      
      selectedBusStopIndex = clickedIndex;
      showBusStopSchedule(busStop);
      createBusStopIcons(viewer);
      
      // Zoom to bus stop
      startBuildingOrbitSequence(viewer, busStop);
      
      console.log(`Bus Stop Selected: "${busStop.name}" (Stop ID: ${busStop.stopId})`);
      
      updateInstructions();
    }
  }, ScreenSpaceEventType.LEFT_DOWN);
  
  return busStopClickHandler;
}

// Toggle bus stops visibility
export function toggleBusStopsVisibility(viewer, updateInstructions) {
  isBusStopsVisible = !isBusStopsVisible;
  
  if (isBusStopsVisible) {
    console.log("Bus stops are now VISIBLE");
    createBusStopIcons(viewer);
  } else {
    console.log("Bus stops are now HIDDEN");
    selectedBusStopIndex = -1;
    busStopEntities.forEach(entity => viewer.entities.remove(entity));
    busStopEntities = [];
    hideBusStopSchedule();
  }
  
  updateInstructions();
  showBusStopToggleFeedback(isBusStopsVisible);
}

// Show bus stop toggle feedback with glassmorphism
function showBusStopToggleFeedback(isVisible) {
  const existingFeedback = document.getElementById('bus-stop-toggle-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
  
  const feedback = document.createElement('div');
  feedback.id = 'bus-stop-toggle-feedback';
  feedback.style.position = 'fixed';
  feedback.style.top = '100px';
  feedback.style.right = '20px';
  feedback.style.background = isVisible ? 
    'rgba(46, 125, 50, 0.9)' : 
    'rgba(158, 158, 158, 0.9)';
  feedback.style.backdropFilter = 'blur(10px)';
  feedback.style.webkitBackdropFilter = 'blur(10px)';
  feedback.style.border = '1px solid rgba(255, 255, 255, 0.2)';
  feedback.style.color = 'white';
  feedback.style.padding = '12px 16px';
  feedback.style.borderRadius = '10px';
  feedback.style.fontSize = '14px';
  feedback.style.fontWeight = 'bold';
  feedback.style.zIndex = '10000';
  feedback.style.transition = 'all 0.3s ease';
  feedback.style.transform = 'translateX(100%)';
  feedback.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
  feedback.style.textShadow = '0 1px 2px rgba(0,0,0,0.3)';
  feedback.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span>${isVisible ? '🚌' : '🚫'}</span>
      <span>Bus Stops ${isVisible ? 'Visible' : 'Hidden'}</span>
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

// Show bus stop schedule in UI with glassmorphism styling
export function showBusStopSchedule(busStop) {
  let scheduleBox = document.getElementById('bus-schedule-box');
  if (!scheduleBox) {
    scheduleBox = createBusScheduleBox();
  }
  
  const detailsDiv = document.getElementById('bus-schedule-details');
  
  detailsDiv.innerHTML = `
    <div style="text-align: center; margin-bottom: 15px;">
      <div style="
        width: 60px;
        height: 60px;
        background: ${busStop.color};
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 24px;
        margin: 0 auto 10px auto;
        border: 2px solid rgba(255,255,255,0.3);
        box-shadow: 0 8px 25px rgba(0,0,0,0.3);
        text-shadow: 0 2px 4px rgba(0,0,0,0.3);
      ">🚌</div>
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">${busStop.name}</div>
      <div style="font-size: 14px; opacity: 0.9; text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Stop ID: ${busStop.stopId}</div>
    </div>
    
    <div style="margin-bottom: 15px;">
      <button onclick="loadRealTimeSchedule('${busStop.stopId}')" style="
        width: 100%;
        padding: 14px;
        background: rgba(46, 125, 50, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.3);
        border-radius: 12px;
        color: white;
        font-weight: bold;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(46, 125, 50, 0.3);
        text-shadow: 0 1px 2px rgba(0,0,0,0.3);
      " onmouseover="this.style.transform='translateY(-2px)'; this.style.background='rgba(46, 125, 50, 0.9)'" onmouseout="this.style.transform='translateY(0px)'; this.style.background='rgba(46, 125, 50, 0.8)'">
        🔄 Load Live Schedule
      </button>
    </div>
    
    <div id="schedule-results" style="
      background: rgba(255,255,255,0.1);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 0;
      border-radius: 12px;
      display: none;
      margin-bottom: 10px;
      max-height: 500px;
      overflow: hidden;
    ">
      <div id="schedule-content"></div>
    </div>
    
    <div style="
      background: rgba(255,255,255,0.1); 
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      padding: 12px; 
      border-radius: 8px; 
      font-size: 12px; 
      opacity: 0.9;
    ">
      💡 <strong style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Tip:</strong> <span style="text-shadow: 0 1px 2px rgba(0,0,0,0.3);">Click "Load Live Schedule" to see the real Simply Transport schedule in the window below.</span>
    </div>
  `;
  
  scheduleBox.style.display = 'block';
  
  console.log(`Bus stop schedule UI displayed for: ${busStop.name}`);
}

// Create bus schedule box with glassmorphism styling
function createBusScheduleBox() {
  const scheduleBox = document.createElement('div');
  scheduleBox.id = 'bus-schedule-box';
  scheduleBox.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 450px;
    max-height: 80vh;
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
    overflow-y: auto;
  `;
  
  scheduleBox.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <h3 style="margin: 0; color: #fff; font-size: 18px; font-weight: bold; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">🚌 Live Bus Schedule</h3>
      <button onclick="hideBusStopSchedule()" style="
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
    
    <div id="bus-schedule-details">
      <!-- Bus schedule details will be populated here -->
    </div>
  `;
  
  document.body.appendChild(scheduleBox);
  return scheduleBox;
}

// Hide bus stop schedule
export function hideBusStopSchedule() {
  const scheduleBox = document.getElementById('bus-schedule-box');
  if (scheduleBox) {
    scheduleBox.style.display = 'none';
  }
  selectedBusStopIndex = -1;
}

// Load real-time schedule by embedding Simply Transport website
export async function loadRealTimeSchedule(stopId) {
  const scheduleResults = document.getElementById('schedule-results');
  const scheduleContent = document.getElementById('schedule-content');
  
  console.log(`Loading real Simply Transport website for stop ID: ${stopId}`);
  console.log(`URL: https://simplytransport.ie/realtime/stop/${stopId}`);
  
  // Show loading state with glassmorphism
  scheduleContent.innerHTML = `
    <div style="
      text-align: center; 
      padding: 20px; 
      background: rgba(255,255,255,0.9);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-radius: 12px;
      margin: 8px;
    ">
      <div style="font-size: 18px; margin-bottom: 10px; color: #666;">⏳</div>
      <div style="color: #333; font-weight: bold;">Loading Simply Transport...</div>
      <div style="font-size: 12px; color: #666; margin-top: 5px;">
        Opening live bus schedule website
      </div>
    </div>
  `;
  scheduleResults.style.display = 'block';
  
  try {
    // Create iframe to embed Simply Transport website
    setTimeout(() => {
      scheduleContent.innerHTML = `
        <div style="
          background: rgba(255,255,255,0.95);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-radius: 12px; 
          overflow: hidden; 
          box-shadow: 0 4px 15px rgba(0,0,0,0.2);
          margin: 8px;
        ">
          <div style="
            background: rgba(46, 125, 50, 0.9);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            color: white; 
            padding: 12px; 
            font-weight: bold; 
            font-size: 14px; 
            display: flex; 
            justify-content: space-between; 
            align-items: center;
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
          ">
            <span>🚌 Simply Transport - Live Schedule</span>
            <a href="https://simplytransport.ie/realtime/stop/${stopId}" target="_blank" style="
              color: white; 
              text-decoration: none; 
              background: rgba(255,255,255,0.2); 
              backdrop-filter: blur(5px);
              padding: 6px 10px; 
              border-radius: 6px; 
              font-size: 12px;
              border: 1px solid rgba(255,255,255,0.3);
              transition: all 0.2s ease;
            " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">↗ Open Full</a>
          </div>
          <iframe 
            src="https://simplytransport.ie/realtime/stop/${stopId}" 
            style="
              width: 100%; 
              height: 400px; 
              border: none; 
              background: white;
            "
            title="Simply Transport Live Bus Schedule"
            loading="lazy">
          </iframe>
          <div style="
            background: rgba(245, 245, 245, 0.9);
            backdrop-filter: blur(5px);
            -webkit-backdrop-filter: blur(5px);
            padding: 10px; 
            font-size: 12px; 
            color: #666; 
            text-align: center;
          ">
            Stop ID: ${stopId} • Updates automatically every 30 seconds
          </div>
        </div>
      `;
      
      console.log(`Simply Transport website loaded for stop ${stopId}`);
    }, 1000);
    
  } catch (error) {
    console.error('Error loading Simply Transport website:', error);
    
    // Fallback to direct link with glassmorphism
    scheduleContent.innerHTML = `
      <div style="
        text-align: center; 
        padding: 20px; 
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border-radius: 12px; 
        color: #333;
        margin: 8px;
      ">
        <div style="font-size: 18px; margin-bottom: 10px;">🚌</div>
        <div style="margin-bottom: 15px; font-weight: bold;">Live Bus Schedule</div>
        <div style="font-size: 14px; margin-bottom: 20px; line-height: 1.4;">
          View the real-time bus schedule directly from Simply Transport:
        </div>
        <div style="margin-bottom: 15px;">
          <a href="https://simplytransport.ie/realtime/stop/${stopId}" 
             target="_blank" 
             style="
               color: white; 
               text-decoration: none; 
               font-weight: bold;
               padding: 12px 20px;
               background: rgba(46, 125, 50, 0.8);
               backdrop-filter: blur(10px);
               -webkit-backdrop-filter: blur(10px);
               border: 1px solid rgba(255,255,255,0.3);
               border-radius: 8px;
               display: inline-block;
               box-shadow: 0 4px 12px rgba(46, 125, 50, 0.3);
               transition: all 0.3s ease;
               text-shadow: 0 1px 2px rgba(0,0,0,0.3);
             " onmouseover="this.style.background='rgba(46, 125, 50, 0.9)'" onmouseout="this.style.background='rgba(46, 125, 50, 0.8)'">
            🔗 Open Simply Transport
          </a>
        </div>
        <div style="font-size: 12px; color: #666;">
          Stop ID: ${stopId} • Real-time bus arrivals and departures
        </div>
      </div>
    `;
  }
}

// Display real schedule data from API with glassmorphism styling
function displayRealScheduleData(data) {
  const scheduleContent = document.getElementById('schedule-content');
  
  // Handle different possible API response formats
  let scheduleArray = [];
  
  if (Array.isArray(data)) {
    scheduleArray = data;
  } else if (data.results && Array.isArray(data.results)) {
    scheduleArray = data.results;
  } else if (data.departures && Array.isArray(data.departures)) {
    scheduleArray = data.departures;
  } else {
    console.log("Unknown API response format:", data);
    throw new Error("Unknown API response format");
  }
  
  if (scheduleArray.length === 0) {
    scheduleContent.innerHTML = `
      <div style="
        text-align: center; 
        padding: 20px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        border-radius: 12px;
        margin: 8px;
      ">
        <div style="font-size: 18px; margin-bottom: 10px;">📅</div>
        <div>No buses scheduled at this time</div>
        <div style="font-size: 12px; opacity: 0.8; margin-top: 8px;">
          Real data from Simply Transport API
        </div>
      </div>
    `;
    return;
  }
  
  scheduleContent.innerHTML = `
    <div style="
      margin: 8px;
      padding: 12px;
      background: rgba(255,255,255,0.9);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-radius: 12px;
    ">
      <div style="margin-bottom: 10px; font-weight: bold; text-align: center; font-size: 14px; color: #4CAF50;">
        ✅ Live Bus Schedule - Helix Stop
      </div>
      <div style="margin-bottom: 15px; text-align: center; font-size: 12px; opacity: 0.8;">
        Stop ID: 8220DB007571 • Real bus numbers from Simply Transport
      </div>
      ${scheduleArray.map(bus => `
        <div style="
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          background: rgba(76, 175, 80, 0.2);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          border: 1px solid rgba(76, 175, 80, 0.3);
          border-radius: 8px;
          margin-bottom: 8px;
          border-left: 4px solid #4CAF50;
        ">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="
              background: rgba(25, 118, 210, 0.9);
              backdrop-filter: blur(5px);
              color: white;
              padding: 6px 10px;
              border-radius: 6px;
              font-weight: bold;
              font-size: 14px;
              min-width: 45px;
              text-align: center;
              box-shadow: 0 2px 8px rgba(0,0,0,0.2);
              text-shadow: 0 1px 2px rgba(0,0,0,0.3);
            ">${bus.busNumber && bus.busNumber !== 'Unknown' ? `#${  bus.busNumber}` : (bus.route || bus.routeId || 'N/A')}</div>
            <div>
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 2px;">${bus.destination || bus.headsign || 'City Centre'}</div>
              <div style="font-size: 11px; opacity: 0.8; color: #2E7D32;">
                ${bus.route && bus.busNumber && bus.busNumber !== 'Unknown' ? `Route ${bus.route} • ` : ''}🟢 Live from Simply Transport
              </div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: bold; font-size: 16px; color: #1B5E20;">
              ${bus.expectedArrival || bus.arrivalTime || bus.time || 'Due'}
            </div>
            <div style="font-size: 11px; opacity: 0.8;">${bus.scheduledTime || ''}</div>
          </div>
        </div>
      `).join('')}
      
      <div style="
        text-align: center; 
        margin-top: 15px; 
        padding: 10px; 
        background: rgba(76, 175, 80, 0.1); 
        backdrop-filter: blur(5px);
        border: 1px solid rgba(76, 175, 80, 0.2);
        border-radius: 6px;
      ">
        <div style="font-size: 12px; opacity: 0.9; margin-bottom: 5px;">
          🔄 Real-time data • Updates every 30 seconds
        </div>
        <div style="font-size: 11px; opacity: 0.7;">
          Showing actual bus numbers from Dublin Bus fleet
        </div>
      </div>
    </div>
  `;
}

// Generate mock schedule data for demonstration when real API fails
function generateMockScheduleData() {
  const routes = ['4', '11', '13', '16', '44A'];
  const now = new Date();
  const scheduleData = [];
  
  for (let i = 0; i < 8; i++) {
    const departureTime = new Date(now.getTime() + (Math.random() * 60 + 5) * 60000);
    const route = routes[Math.floor(Math.random() * routes.length)];
    const destination = getDestinationForRoute(route);
    const minutesUntil = Math.ceil((departureTime - now) / 60000);
    const busNumber = Math.floor(Math.random() * 9000) + 1000; // Generate 4-digit bus number
    
    scheduleData.push({
      busNumber: busNumber.toString(),
      route: route,
      destination: destination,
      departureTime: departureTime.toLocaleTimeString('en-IE', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      time: minutesUntil <= 1 ? 'Due' : `${minutesUntil} min`,
      minutesUntil: minutesUntil,
      realTime: Math.random() > 0.3 // 70% real-time, 30% scheduled
    });
  }
  
  return scheduleData.sort((a, b) => a.minutesUntil - b.minutesUntil);
}

// Get destination for route number
function getDestinationForRoute(route) {
  const destinations = {
    '4': 'Ballymun',
    '11': 'City Centre',
    '13': 'Finglas',
    '16': 'Rathfarnham',
    '44A': 'Clontarf'
  };
  return destinations[route] || 'City Centre';
}

// Display schedule data (for fallback/demo) with glassmorphism styling
function displayScheduleData(scheduleData, isDemoData = false) {
  const scheduleContent = document.getElementById('schedule-content');
  
  if (scheduleData.length === 0) {
    scheduleContent.innerHTML = `
      <div style="
        text-align: center; 
        padding: 20px;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        border-radius: 12px;
        margin: 8px;
      ">
        <div style="font-size: 18px; margin-bottom: 10px;">📅</div>
        <div>No buses scheduled at this time</div>
      </div>
    `;
    return;
  }
  
  const headerText = isDemoData ? 
    "📊 Demo Bus Schedule Data" : 
    "🕐 Next Departures";
  
  const headerColor = isDemoData ? "#FF9800" : "#4CAF50";
  
  scheduleContent.innerHTML += `
    <div style="
      margin: 8px;
      padding: 12px;
      background: rgba(255,255,255,0.9);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border-radius: 12px;
    ">
      <div style="margin-bottom: 10px; font-weight: bold; text-align: center; font-size: 14px; color: ${headerColor};">
        ${headerText}
      </div>
      ${scheduleData.map(bus => `
        <div style="
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          background: ${isDemoData ? 'rgba(255, 152, 0, 0.2)' : (bus.realTime ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 255, 255, 0.1)')};
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          border: 1px solid ${isDemoData ? 'rgba(255, 152, 0, 0.3)' : (bus.realTime ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255, 193, 7, 0.3)')};
          border-radius: 6px;
          margin-bottom: 8px;
          border-left: 4px solid ${isDemoData ? '#FF9800' : (bus.realTime ? '#4CAF50' : '#FFC107')};
        ">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="
              background: rgba(25, 118, 210, 0.9);
              backdrop-filter: blur(5px);
              color: white;
              padding: 4px 8px;
              border-radius: 4px;
              font-weight: bold;
              font-size: 12px;
              min-width: 40px;
              text-align: center;
              text-shadow: 0 1px 2px rgba(0,0,0,0.3);
            ">${bus.busNumber ? `#${  bus.busNumber}` : (bus.route || 'N/A')}</div>
            <div>
              <div style="font-weight: bold; font-size: 13px;">${bus.destination}</div>
              <div style="font-size: 11px; opacity: 0.8;">
                ${bus.route && bus.busNumber ? `Route ${bus.route} • ` : ''}${isDemoData ? '🔶 Demo Data' : (bus.realTime ? '🟢 Real-time' : '🟡 Scheduled')}
              </div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: bold; font-size: 14px;">
              ${bus.time || (bus.minutesUntil <= 1 ? 'Due' : `${bus.minutesUntil} min`)}
            </div>
            <div style="font-size: 11px; opacity: 0.8;">${bus.departureTime || ''}</div>
          </div>
        </div>
      `).join('')}
      
      <div style="
        text-align: center; 
        margin-top: 15px; 
        font-size: 11px; 
        opacity: 0.7;
        background: rgba(245, 245, 245, 0.2);
        backdrop-filter: blur(5px);
        padding: 8px;
        border-radius: 6px;
      ">
        ${isDemoData ? 
          '🔶 Demo data with sample bus numbers' : 
          '🔄 Data updates every 30 seconds'
        }
      </div>
    </div>
  `;
}

// Getters for state
export function getSelectedBusStopIndex() {
  return selectedBusStopIndex;
}

export function getIsBusStopsVisible() {
  return isBusStopsVisible;
}

// Cleanup function
export function cleanupBusStops(viewer) {
  if (busStopClickHandler) {
    busStopClickHandler.destroy();
    busStopClickHandler = null;
  }
  
  busStopEntities.forEach(entity => viewer.entities.remove(entity));
  busStopEntities = [];
  
  hideBusStopSchedule();
}

// Make functions globally available for HTML onclick handlers
window.loadRealTimeSchedule = loadRealTimeSchedule;
window.hideBusStopSchedule = hideBusStopSchedule;