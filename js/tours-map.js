/* ============================================
   TOURS MAP JAVASCRIPT - Tours & Travels
   ============================================ */

let toursMap;
let mapMarkers = [];
const mapLocationData = {};
const regionBounds = {};

// Define India regions with their geographic boundaries and centers
const indiaRegions = {
    'North India': {
        bounds: [[30, 72], [35, 80]],
        center: [28.7, 77.1],
        cities: ['Delhi', 'Jaipur', 'Udaipur', 'Jaisalmer', 'Rishikesh', 'Shimla', 'Nainital', 'Pushkar', 'Ayodhya', 'Gulmarg']
    },
    'South India': {
        bounds: [[8, 72], [15, 79]],
        center: [12, 75.5],
        cities: ['Kerala', 'Goa', 'Andaman', 'Hampi', 'Mysore', 'Ooty', 'Bangalore']
    },
    'East India': {
        bounds: [[22, 85], [28, 92]],
        center: [25, 88.5],
        cities: ['Darjeeling', 'Kolkata', 'Sikkim']
    },
    'West India': {
        bounds: [[15, 70], [23, 74]],
        center: [19, 72.5],
        cities: ['Mumbai', 'Ahmedabad', 'Gujrat']
    },
    'Northeast India': {
        bounds: [[24, 86], [30, 97]],
        center: [27.5, 88.5],
        cities: ['Sikkim']
    }
};

/**
 * Initialize the map
 */
function initializeMap() {
    // Set India center view initially
    toursMap = L.map('toursMap').setView([20, 78], 4);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
        minZoom: 2
    }).addTo(toursMap);

    // Add markers for all tours
    addToursMarkers();

    // Add clickable region rectangles
    drawRegionBounds();

    // Setup map controls
    setupMapControls();

    // Add map click handler for region detection
    toursMap.on('click', (e) => {
        handleMapClick(e.latlng);
    });

    // Handle window resize for map responsiveness
    window.addEventListener('resize', () => {
        setTimeout(() => {
            toursMap.invalidateSize();
        }, 100);
    });
}

/**
 * Draw region boundary rectangles on the map
 */
function drawRegionBounds() {
    Object.entries(indiaRegions).forEach(([regionName, regionData]) => {
        const bounds = L.latLngBounds([regionData.bounds[0], regionData.bounds[1]]);

        const rectangle = L.rectangle(bounds, {
            color: '#2563EB',
            weight: 2,
            opacity: 0.1,
            fill: true,
            fillColor: '#2563EB',
            fillOpacity: 0.05,
            interactive: true
        }).addTo(toursMap);

        // Add region label
        const center = L.latLng(regionData.center[0], regionData.center[1]);
        const label = L.marker(center, {
            icon: L.divIcon({
                className: 'region-label',
                html: `<div style="background: rgba(37, 99, 235, 0.8); color: white; padding: 8px 12px; border-radius: 4px; font-weight: bold; font-size: 12px; text-align: center; white-space: nowrap;">${regionName}</div>`,
                iconSize: [120, 30]
            })
        }).addTo(toursMap);

        // Make rectangle clickable
        rectangle.on('click', () => {
            filterMapToursByRegion(regionName);
        });

        label.on('click', () => {
            filterMapToursByRegion(regionName);
        });

        regionBounds[regionName] = bounds;
    });
}

/**
 * Handle map click events - detect which region was clicked
 */
function handleMapClick(latlng) {
    for (const [regionName, regionData] of Object.entries(indiaRegions)) {
        const bounds = regionBounds[regionName];
        if (bounds && bounds.contains(latlng)) {
            filterMapToursByRegion(regionName);
            break;
        }
    }
}

/**
 * Add markers for all tours on the map
 */
function addToursMarkers() {
    mapMarkers = [];
    mapLocationData = {};

    if (!allTours || allTours.length === 0) {
        console.warn('No tours data available');
        return;
    }

    allTours.forEach(tour => {
        if (tour.latitude && tour.longitude) {
            const marker = L.marker([tour.latitude, tour.longitude], {
                icon: L.icon({
                    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
                    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                    iconSize: [25, 41],
                    shadowSize: [41, 41],
                    iconAnchor: [12, 41],
                    shadowAnchor: [12, 41],
                    popupAnchor: [1, -34]
                })
            }).addTo(toursMap);

            // Create popup content
            const popupContent = `
                <div class="tour-popup">
                    <h6>${tour.name}</h6>
                    <p><i class="fas fa-map-marker-alt me-1"></i>${tour.location}</p>
                    <p><i class="fas fa-calendar me-1"></i>${tour.duration}</p>
                    <p><strong>₹${tour.price.toLocaleString('en-IN')}</strong>/person</p>
                    <div class="mt-2">
                        <a href="tour-details.html?id=${tour.id}" class="btn btn-primary btn-sm btn-block" style="display:block; width:100%; text-align:center; margin-bottom: 0.25rem;">View Details</a>
                        <a href="booking.html?tour=${tour.id}" class="btn btn-outline-primary btn-sm btn-block" style="display:block; width:100%; text-align:center;">Book Now</a>
                    </div>
                </div>
            `;

            marker.bindPopup(popupContent);
            marker.tourData = tour;

            mapMarkers.push(marker);

            // Group tours by location
            if (!mapLocationData[tour.location]) {
                mapLocationData[tour.location] = [];
            }
            mapLocationData[tour.location].push(marker);
        }
    });

    console.log(`Added ${mapMarkers.length} markers to map`);
}

/**
 * Setup map control buttons and chips
 */
function setupMapControls() {
    const chipsContainer = document.getElementById('mapLocationChips');
    if (!chipsContainer) return;

    // Clear existing chips
    chipsContainer.innerHTML = '';

    // Create section for region chips
    const regionSection = document.createElement('div');
    regionSection.className = 'map-chips-section';
    regionSection.innerHTML = '<strong style="font-size: 12px; color: #666; margin-right: 10px;">Regions:</strong>';

    // Create region chips
    Object.keys(indiaRegions).forEach(regionName => {
        const chip = document.createElement('button');
        chip.className = 'map-region-chip';
        chip.setAttribute('data-region', regionName);
        chip.innerHTML = `<i class="fas fa-map me-1"></i> ${regionName}`;
        chip.onclick = (e) => {
            e.preventDefault();
            filterMapToursByRegion(regionName);
        };
        regionSection.appendChild(chip);
    });

    chipsContainer.appendChild(regionSection);

    // Create section for location chips
    const locationSection = document.createElement('div');
    locationSection.className = 'map-chips-section';
    locationSection.innerHTML = '<strong style="font-size: 12px; color: #666; margin-right: 10px; margin-top: 10px; display: block;">Cities:</strong>';

    // Get unique locations from map data
    const locations = Object.keys(mapLocationData).sort();

    // Add "All" option first
    const allChip = document.createElement('button');
    allChip.className = 'map-tour-chip active';
    allChip.setAttribute('data-location', 'all');
    allChip.innerHTML = `<i class="fas fa-globe me-1"></i> All Tours`;
    allChip.onclick = (e) => {
        e.preventDefault();
        resetMapView();
    };
    locationSection.appendChild(allChip);

    // Create chips for each location
    locations.forEach(location => {
        const chip = document.createElement('button');
        chip.className = 'map-tour-chip';
        chip.setAttribute('data-location', location);
        chip.innerHTML = `<i class="fas fa-map-pin me-1"></i> ${location}`;
        chip.onclick = (e) => {
            e.preventDefault();
            filterMapTours(location);
        };
        locationSection.appendChild(chip);
    });

    chipsContainer.appendChild(locationSection);

    // Setup reset view button
    const resetBtn = document.getElementById('resetMapView');
    if (resetBtn) {
        resetBtn.onclick = () => {
            resetMapView();
        };
    }
}

/**
 * Filter map tours by region
 */
function filterMapToursByRegion(regionName) {
    // Clear all markers
    mapMarkers.forEach(marker => {
        toursMap.removeLayer(marker);
    });

    // Get tours in this region
    const regionData = indiaRegions[regionName];
    const regionTours = [];

    if (regionData) {
        regionData.cities.forEach(city => {
            if (mapLocationData[city]) {
                regionTours.push(...mapLocationData[city]);
            }
        });

        // Add region-specific tours
        if (regionTours.length > 0) {
            regionTours.forEach(marker => {
                toursMap.addLayer(marker);
            });

            // Fit map to region
            const bounds = regionBounds[regionName];
            if (bounds) {
                toursMap.fitBounds(bounds, { padding: [50, 50] });
            }
        }
    }

    // Update chips to show region as active
    updateRegionChips(regionName);
}

/**
 * Update region chips to show selected region
 */
function updateRegionChips(selectedRegion) {
    document.querySelectorAll('.map-region-chip').forEach(chip => {
        chip.classList.remove('active');
    });

    const activeChip = document.querySelector(`[data-region="${selectedRegion}"]`);
    if (activeChip) {
        activeChip.classList.add('active');
    }
}

/**
 * Filter map tours by location
 */
function filterMapTours(location) {
    // Clear region chips
    document.querySelectorAll('.map-region-chip').forEach(chip => {
        chip.classList.remove('active');
    });

    // Update active chip
    document.querySelectorAll('.map-tour-chip').forEach(chip => {
        chip.classList.remove('active');
    });

    const activeChip = document.querySelector(`[data-location="${location}"]`);
    if (activeChip) {
        activeChip.classList.add('active');
    }

    // Clear all markers
    mapMarkers.forEach(marker => {
        toursMap.removeLayer(marker);
    });

    if (location === 'all') {
        // Show all markers
        mapMarkers.forEach(marker => {
            toursMap.addLayer(marker);
        });
        resetMapView();
    } else {
        // Show only markers for selected location
        const locationMarkers = mapLocationData[location] || [];
        locationMarkers.forEach(marker => {
            toursMap.addLayer(marker);
        });

        // Fit map to these markers if they exist
        if (locationMarkers.length > 0) {
            const group = new L.featureGroup(locationMarkers);
            toursMap.fitBounds(group.getBounds().pad(0.1), { maxZoom: 12 });
        }
    }
}

/**
 * Reset map view to world/India
 */
function resetMapView() {
    toursMap.setView([20, 78], 4);

    // Show all markers
    mapMarkers.forEach(marker => {
        toursMap.addLayer(marker);
    });

    // Clear active chips
    document.querySelectorAll('.map-tour-chip').forEach(chip => {
        chip.classList.remove('active');
    });

    const resetBtn = document.querySelector('[data-location="all"]');
    if (resetBtn) {
        resetBtn.classList.add('active');
    }
}

/**
 * Update map when tours are filtered
 */
function updateMapForFilteredTours(tours) {
    // This can be called when tour filters are applied
    // For now, we keep all markers visible and let location filtering handle visibility
}

/**
 * Initialize map when page loads
 */
document.addEventListener('DOMContentLoaded', () => {
    // Wait for tours data to load
    const mapWaitInterval = setInterval(() => {
        if (typeof allTours !== 'undefined' && allTours.length > 0) {
            clearInterval(mapWaitInterval);

            // Small delay to ensure DOM is ready
            setTimeout(() => {
                const mapContainer = document.getElementById('toursMap');
                if (mapContainer) {
                    initializeMap();
                }
            }, 100);
        }
    }, 100);

    // Timeout after 5 seconds
    setTimeout(() => {
        clearInterval(mapWaitInterval);
    }, 5000);
});
