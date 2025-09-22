// config.js - Configuration and Constants

// API Keys and Configuration
export const CONFIG = {
  CESIUM_TOKEN: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJhNjk1ZWVhZS0wZDA4LTQ3MTMtODM2Yi1jYzU3MzI0ZTk3MTIiLCJpZCI6MjE1MTQzLCJpYXQiOjE3MTU2OTAxODR9.UBb3DzD3e1fu8brwMCtD4uA365zNrthnLcRXx-DDvhg",
  GOOGLE_API_KEY: "AIzaSyAZQCursh9X7SiDEWaWsVJIP-mVJrnMsyY", // Keep for potential fallback
  
  // Cesium Ion Asset IDs for DCU buildings
  ION_ASSETS: {
    DCU_GLA: 3472987,    // DCU GLA L20
    POLARIS: 3469813     // Polaris GLTFTOFBX
    //cesiummap: 2275207
  }
};

// Room data from Excel file
export const roomData = [
  {"Room ": "S127", "Building": "Foirgneamh Stokes - Stokes Building [S]", "Floor ": "First Floor ", "id": 30},
  {"Room ": "S113", "Building": "Foirgneamh Stokes - Stokes Building [S]", "Floor ": "First Floor ", "id": 30}
];

// 35 DCU Buildings with positioned coordinates (without bus stop)
export const dcuBuildings = [
  { id: 1, name: "Accommodation Reception - Failte Loistin [W]", position: [-6.258614, 53.384030], color: "#E74C3C" },
  { id: 2, name: "Albert College - Colaiste Albert [A]", position: [-6.260687, 53.385603], color: "#3498DB" },
  { id: 3, name: "Bea Orpen Building - Foirgneamh Bea Orpen [D]", position: [-6.259973, 53.385168], color: "#3498DB" },
  { id: 4, name: "Centre for Talented Youth, Ireland - Ionad don Aos Og Treitheach(CTYI) [P]", position: [-6.261160, 53.386062], color: "#3498DB" },
  { id: 5, name: "College Park Residence - Arais Chonaithe Phairc an Chollaiste", position: [-6.258195, 53.383440], color: "#E74C3C" },
  { id: 6, name: "Creche - Naiolann", position: [-6.261307, 53.387018], color: "#3498DB" },
  { id: 7, name: "DCU Business School - An Scoil Gno OCBAC [Q]", position: [-6.257551, 53.386391], color: "#3498DB" },
  { id: 8, name: "Mac Cormac Building - Foirgneamh Mac Cormac [QA]", position: [-6.256799, 53.386046], color: "#3498DB" },
  { id: 9, name: "Estates Office - Oifig Eastait [E]", position: [-6.258322, 53.387163], color: "#3498DB" },
  { id: 10, name: "Gym, Pool and Sports Complex - Larionad Spoirt agus Linn Snamha [U]", position: [-6.258092, 53.384725], color: "#3498DB" },
  { id: 11, name: "Hamilton Building - Foirgneamh Hamilton [J]", position: [-6.259621, 53.385407], color: "#3498DB" },
  { id: 12, name: "Hampstead Residences - Arais Chonaithe Hampstead", position: [-6.257662, 53.383992], color: "#E74C3C" },
  { id: 13, name: "Healthy Living Centre - Ionad Dea-mhaireachtala [H]", position: [-6.254298, 53.385732], color: "#3498DB" },
  { id: 14, name: "Henry Grattan Building  - Foirgneamh Henry Grattan (An tSraid) [C]", position: [-6.259946, 53.386281], color: "#3498DB" },
  { id: 15, name: "Interfaith Centre - An tIonad Idirchreidimh", position: [-6.258947, 53.385502], color: "#3498DB" },
  { id: 16, name: "International Academy - An tAcadamh Idirnaisiunita [B]", position: [-6.253396, 53.384722], color: "#3498DB" },
  { id: 17, name: "Digital Technology Solutions - Reitigh Teicneolaiocha Digiti [CA]", position: [-6.259232, 53.385934], color: "#3498DB" },
  { id: 18, name: "John and Aileen O'Reilly Library - Leabharlann John agus Aileen O'Reilly [Y]", position: [-6.254565, 53.384233], color: "#3498DB" },
  { id: 19, name: "Larkfield Residences - Arais Chonaithe Larkfield", position: [-6.257008, 53.384609], color: "#E74C3C" },
  { id: 20, name: "Lonsdale Building - Foirgneamh Lonsdale [X]", position: [-6.254844, 53.384937], color: "#3498DB" },
  { id: 21, name: "Marconi Building - Foirgneamh Marconi [N]", position: [-6.256212, 53.385178], color: "#3498DB" },
  { id: 22, name: "McNulty Building - Foirgneamh McNulty [L]", position: [-6.257682, 53.385673], color: "#3498DB" },
  { id: 23, name: "Multi-Storey Car Park - Carrchlos Ilstorach ", position: [-6.257082, 53.386673], color: "#FFD700" },
  { id: 24, name: "Life Sciences Research Facility - Ais Taighde Eolaiocha na Beatha [G]", position: [-6.254182, 53.385152], color: "#3498DB" },
  { id: 25, name: "Nano Research Facility Building - Foirgneamh Aonad Taighde Nano [GA]", position: [-6.253717, 53.385424], color: "#3498DB" },
  { id: 26, name: "Alice Reeves Building - Foirgneamh Alice Reeves [H]", position: [-6.255019, 53.386074], color: "#3498DB" },
  { id: 27, name: "Postgraduate Residences A - Aras na nIarcheimithe A", position: [-6.259471, 53.385103], color: "#E74C3C" },
  { id: 28, name: "Mary Bruck Building - Foirgneamh Mary Bruck", position: [-6.260367, 53.385351], color: "#E74C3C" },
  { id: 29, name: "Main Restaurant - Priomhbhialann", position: [-6.260919, 53.385842], color: "#3498DB" },
  { id: 30, name: "Stokes Building - Foirgneamh Stokes [S]", position: [-6.255684599999999, 53.3856766], color: "#3498DB" },
  { id: 31, name: "Stokes Extension - Sineadh Stokes [SA]", position: [-6.256486, 53.385670], color: "#3498DB" },
  { id: 32, name: "Student Centre \"U\" Building - Ionad \"U\" na Mac Leinn [K]", position: [-6.258507, 53.385114], color: "#3498DB" },
  { id: 33, name: "Terence Larkin Theatre - Amharclann Terence Larkin [T]", position: [-6.258253, 53.386287], color: "#3498DB" },
  { id: 34, name: "The Helix", position: [-6.259265, 53.386610], color: "#3498DB" },
  { id: 35, name: "The Polaris Building - Foirgneamh Polaris [FT]", position: [-6.255968, 53.386460], color: "#3498DB" }
];

// DCU Bus Stops with real-time schedule integration
export const dcuBusStops = [
  { 
    id: 1, 
    name: "Bus Stop - Helix", 
    position: [-6.258706, 53.386778], 
    color: "#2E7D32",
    stopId: "8220DB007571", // Real Dublin Bus stop ID
    routes: ["4", "11", "13", "16", "44A"]
  }

];

// Campus boundary coordinates
export const campusBoundary = [
  [-6.258838, 53.383940], [-6.258872, 53.383933], [-6.258014, 53.382733], [-6.256522, 53.383364],
  [-6.256078, 53.383447], [-6.254950, 53.383875], [-6.254533, 53.383527], [-6.253372, 53.383207],
  [-6.253133, 53.384149], [-6.252800, 53.385559], [-6.258520, 53.387500], [-6.259580, 53.387000],
  [-6.261390, 53.387340], [-6.261518, 53.386122], [-6.261556, 53.385490], [-6.261586, 53.385038],
  [-6.258737, 53.384707]
];

// Default settings
export const DEFAULTS = {
  CURRENT_POSITION: 30, // Stokes Building ID
  STOKES_BUILDING: {
    id: 30,
    position: [-6.255684599999999, 53.3856766]
  },
  DCU_CENTER: [-6.2572, 53.3856],
  CAMERA_HEIGHT: 1400,
  ORBIT_HEIGHT: 800,
  BUILDING_ZOOM_HEIGHT: 250
};