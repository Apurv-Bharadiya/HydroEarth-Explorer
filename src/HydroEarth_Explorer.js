/**
 * ============================================================================
 * HydroEarth-Explorer v1.0 — Watershed & Flood Intelligence App
 * Author: Apurv Bharadiya (L.D. College of Engineering, Ahmedabad)
 * Data:   CHIRPS Daily, Copernicus Sentinel-1 IW GRD, SRTM 30m,
 *         WWF HydroSHEDS (HydroBASINS L7 & Flow Acc), JRC Global Surface Water
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. CONFIGURATION & PRESET BASINS
// ----------------------------------------------------------------------------
var PRESETS = {
  'Ahmedabad — Sabarmati Urban Corridor': {
    center: [72.5714, 23.0225, 11],
    geom: ee.Geometry.Rectangle([72.46, 22.92, 72.70, 23.14])
  },
  'Rajkot — Aji River Watershed': {
    center: [70.8022, 22.3039, 11],
    geom: ee.Geometry.Rectangle([70.68, 22.20, 70.92, 22.40])
  },
  'Surat — Lower Tapi Floodplain': {
    center: [72.8311, 21.1702, 11],
    geom: ee.Geometry.Rectangle([72.70, 21.06, 72.96, 21.28])
  },
  'Mumbai — Mithi & Coastal Basin': {
    center: [72.8777, 19.0760, 11],
    geom: ee.Geometry.Rectangle([72.78, 18.92, 72.98, 19.24])
  },
  'Assam — Kaziranga Brahmaputra Plains': {
    center: [93.3600, 26.6500, 10],
    geom: ee.Geometry.Rectangle([93.10, 26.52, 93.65, 26.78])
  }
};

var SAR_THRESHOLDS = {
  '-2.0 dB (High Sensitivity)': -2.0,
  '-2.5 dB (Sensitive)': -2.5,
  '-3.0 dB (Standard)': -3.0,
  '-3.5 dB (Moderate)': -3.5,
  '-4.0 dB (Conservative)': -4.0,
  '-4.5 dB (Strict Open Water)': -4.5
};

var HYDROBASINS = ee.FeatureCollection('WWF/HydroSHEDS/v1/Basins/hybas_7');
var SRTM = ee.Image('USGS/SRTMGL1_003').select('elevation');
var FLOW_ACC = ee.Image('WWF/HydroSHEDS/15ACC').select('b1');
var JRC = ee.Image('JRC/GSW1_4/GlobalSurfaceWater');
var CHIRPS = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY').select('precipitation');

var state = {
  aoi: PRESETS['Ahmedabad — Sabarmati Urban Corridor'].geom,
  aoiLabel: 'Ahmedabad — Sabarmati Urban Corridor',
  basinPickMode: false
};

// ----------------------------------------------------------------------------
// 2. CORE LAYOUT (CLEAN TECHNICAL LIGHT SIDEBAR + FULL-BLEED MAP)
// ----------------------------------------------------------------------------
ui.root.clear();

var mapPanel = ui.Map();
mapPanel.setOptions('TERRAIN');
mapPanel.style().set('cursor', 'crosshair');
mapPanel.setControlVisibility({
  all: false,
  layerList: true,
  zoomControl: true,
  scaleControl: true,
  mapTypeControl: true,
  fullscreenControl: true
});

var drawingTools = mapPanel.drawingTools();
drawingTools.setShown(false);
drawingTools.setDrawModes(['polygon', 'rectangle']);

var sidebar = ui.Panel({
  layout: ui.Panel.Layout.flow('vertical'),
  style: {
    width: '390px',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    padding: '0px'
  }
});

ui.root.add(ui.SplitPanel({
  firstPanel: sidebar,
  secondPanel: mapPanel,
  orientation: 'horizontal',
  wipe: false
}));

function makeCard() {
  return ui.Panel({
    style: {
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      margin: '8px 12px',
      padding: '12px'
    }
  });
}

function makeSectionTitle(text) {
  return ui.Label({
    value: text,
    style: {
      fontSize: '11px',
      fontWeight: 'bold',
      color: '#1e3a8a',
      backgroundColor: '#ffffff',
      margin: '0 0 8px 0'
    }
  });
}

// ----------------------------------------------------------------------------
// 3. HEADER & STATUS BANNER
// ----------------------------------------------------------------------------
var headerPanel = ui.Panel({
  style: {
    backgroundColor: '#0f172a',
    padding: '14px 16px',
    margin: '0 0 4px 0'
  }
});
headerPanel.add(ui.Label({
  value: 'HydroEarth-Explorer',
  style: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#ffffff',
    backgroundColor: '#0f172a',
    margin: '0'
  }
}));
headerPanel.add(ui.Label({
  value: 'Watershed & Flood Intelligence | CHIRPS · Sentinel-1 SAR · HydroSHEDS · JRC',
  style: {
    fontSize: '11px',
    color: '#cbd5e1',
    backgroundColor: '#0f172a',
    margin: '4px 0 0 0'
  }
}));
sidebar.add(headerPanel);

var statusLabel = ui.Label({
  value: 'Ready. Select a preset, click a HydroBASIN, or draw a custom polygon.',
  style: {
    fontSize: '11px',
    color: '#1d4ed8',
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    padding: '6px 10px',
    margin: '6px 12px 2px 12px',
    stretch: 'horizontal'
  }
});
sidebar.add(statusLabel);

// ----------------------------------------------------------------------------
// 4. SECTION 1: AREA OF INTEREST (PRESET + CLICK-A-BASIN + DRAW POLYGON)
// ----------------------------------------------------------------------------
var aoiCard = makeCard();
aoiCard.add(makeSectionTitle('1. AREA OF INTEREST (AOI)'));

var presetSelect = ui.Select({
  items: Object.keys(PRESETS),
  value: 'Ahmedabad — Sabarmati Urban Corridor',
  style: { stretch: 'horizontal', margin: '0 0 8px 0' },
  onChange: function(name) {
    state.basinPickMode = false;
    basinBtn.setLabel('Click Basin on Map (HydroBASINS)');
    drawingTools.setShown(false);
    drawingTools.layers().reset();
    state.aoi = PRESETS[name].geom;
    state.aoiLabel = name;
    var c = PRESETS[name].center;
    mapPanel.setCenter(c[0], c[1], c[2]);
    runAnalysis();
  }
});
aoiCard.add(presetSelect);

var basinBtn = ui.Button({
  label: 'Click Basin on Map (HydroBASINS)',
  style: { stretch: 'horizontal', margin: '0 0 6px 0' },
  onClick: function() {
    state.basinPickMode = !state.basinPickMode;
    if (state.basinPickMode) {
      drawingTools.setShown(false);
      basinBtn.setLabel('✓ Basin Pick Active — Click Anywhere on Map');
      statusLabel.setValue('Click any location on the map to select its HydroBASINS L7 watershed.');
    } else {
      basinBtn.setLabel('Click Basin on Map (HydroBASINS)');
      statusLabel.setValue('Basin pick mode paused.');
    }
  }
});

var drawBtn = ui.Button({
  label: 'Draw Custom Polygon / Box',
  style: { stretch: 'horizontal', margin: '0' },
  onClick: function() {
    state.basinPickMode = false;
    basinBtn.setLabel('Click Basin on Map (HydroBASINS)');
    drawingTools.layers().reset();
    drawingTools.setShown(true);
    drawingTools.setShape('polygon');
    drawingTools.draw();
    statusLabel.setValue('Draw a polygon on the map and double-click to finish.');
  }
});

aoiCard.add(basinBtn);
aoiCard.add(drawBtn);
sidebar.add(aoiCard);

// ----------------------------------------------------------------------------
// 5. SECTION 2: TIME WINDOWS & SAR SENSITIVITY
// ----------------------------------------------------------------------------
var paramCard = makeCard();
paramCard.add(makeSectionTitle('2. ANALYSIS WINDOWS & SAR THRESHOLD'));

var preStartBox = ui.Textbox({ value: '2025-04-01', style: { width: '105px' } });
var preEndBox   = ui.Textbox({ value: '2025-05-31', style: { width: '105px' } });
var evtStartBox = ui.Textbox({ value: '2025-07-01', style: { width: '105px' } });
var evtEndBox   = ui.Textbox({ value: '2025-09-30', style: { width: '105px' } });

paramCard.add(ui.Panel([
  ui.Label('Dry Baseline:', { width: '110px', fontSize: '11px', backgroundColor: '#ffffff', margin: '8px 4px 0 0' }),
  preStartBox,
  preEndBox
], ui.Panel.Layout.flow('horizontal'), { backgroundColor: '#ffffff' }));

paramCard.add(ui.Panel([
  ui.Label('Monsoon / Event:', { width: '110px', fontSize: '11px', backgroundColor: '#ffffff', margin: '8px 4px 0 0' }),
  evtStartBox,
  evtEndBox
], ui.Panel.Layout.flow('horizontal'), { backgroundColor: '#ffffff' }));

paramCard.add(ui.Label('SAR VV Backscatter Drop Threshold:', {
  fontSize: '11px', backgroundColor: '#ffffff', margin: '8px 0 2px 0', color: '#334155'
}));

var sarSelect = ui.Select({
  items: Object.keys(SAR_THRESHOLDS),
  value: '-3.0 dB (Standard)',
  style: { stretch: 'horizontal', margin: '0 0 8px 0' }
});
paramCard.add(sarSelect);

var runBtn = ui.Button({
  label: '▶ Run Watershed & Flood Analysis',
  style: { stretch: 'horizontal', fontWeight: 'bold', color: '#1d4ed8' },
  onClick: function() { runAnalysis(); }
});
paramCard.add(runBtn);
sidebar.add(paramCard);

// ----------------------------------------------------------------------------
// 6. SECTION 3: LIVE HYDROLOGICAL KPI SUMMARY PANEL
// ----------------------------------------------------------------------------
var kpiCard = makeCard();
kpiCard.add(makeSectionTitle('3. WATERSHED & FLOOD METRICS'));

var kpiAoi       = ui.Label('Active AOI: —', { fontSize: '11px', fontWeight: 'bold', backgroundColor: '#ffffff', margin: '0 0 4px 0' });
var kpiArea      = ui.Label('Basin Area: Computing...', { fontSize: '11px', backgroundColor: '#ffffff', margin: '2px 0' });
var kpiTerrain   = ui.Label('Elevation / Slope / TWI: Computing...', { fontSize: '11px', backgroundColor: '#ffffff', margin: '2px 0' });
var kpiRain      = ui.Label('CHIRPS Total / Max 1-Day: Computing...', { fontSize: '11px', backgroundColor: '#ffffff', margin: '2px 0' });
var kpiHeavyDays = ui.Label('Heavy Rain Days (>50 mm): Computing...', { fontSize: '11px', backgroundColor: '#ffffff', margin: '2px 0' });
var kpiFlood     = ui.Label('Sentinel-1 Flood Extent: Computing...', {
  fontSize: '11px', fontWeight: 'bold', color: '#1d4ed8', backgroundColor: '#ffffff', margin: '4px 0 0 0'
});

kpiCard.add(kpiAoi);
kpiCard.add(kpiArea);
kpiCard.add(kpiTerrain);
kpiCard.add(kpiRain);
kpiCard.add(kpiHeavyDays);
kpiCard.add(kpiFlood);
sidebar.add(kpiCard);

// ----------------------------------------------------------------------------
// 7. SECTION 4: INTERACTIVE CHIRPS RAINFALL CHART
// ----------------------------------------------------------------------------
var chartCard = makeCard();
chartCard.add(makeSectionTitle('4. CHIRPS DAILY RAINFALL HYETOGRAPH'));
var chartContainer = ui.Panel({ style: { backgroundColor: '#ffffff', margin: '0' } });
chartCard.add(chartContainer);
sidebar.add(chartCard);

sidebar.add(ui.Label({
  value: 'Built by Apurv Bharadiya · github.com/Apurv-Bharadiya/HydroEarth-Explorer',
  style: { fontSize: '10px', color: '#64748b', backgroundColor: '#f8fafc', margin: '4px 14px 12px 14px' }
}));

// ----------------------------------------------------------------------------
// 8. FLOATING ON-MAP LEGEND
// ----------------------------------------------------------------------------
var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px 10px',
    backgroundColor: 'rgba(255,255,255,0.94)',
    border: '1px solid #cbd5e1'
  }
});
legend.add(ui.Label('Map Layers Legend', {
  fontWeight: 'bold', fontSize: '11px', backgroundColor: 'rgba(255,255,255,0)', margin: '0 0 4px 0'
}));

function addLegendRow(color, name) {
  var box = ui.Label({
    style: { backgroundColor: color, padding: '6px', margin: '0 6px 3px 0', border: '1px solid #94a3b8' }
  });
  var lbl = ui.Label(name, {
    fontSize: '10px', margin: '0 0 3px 0', color: '#1e293b', backgroundColor: 'rgba(255,255,255,0)'
  });
  legend.add(ui.Panel([box, lbl], ui.Panel.Layout.flow('horizontal'), { backgroundColor: 'rgba(255,255,255,0)' }));
}
addLegendRow('#2563eb', 'Sentinel-1 Temporary Flood Extent');
addLegendRow('#06b6d4', 'JRC Permanent / Seasonal Water');
addLegendRow('#0f766e', 'High Topographic Wetness (TWI)');
addLegendRow('#dc2626', 'Active AOI / HydroBASIN Boundary');
mapPanel.add(legend);

// ----------------------------------------------------------------------------
// 9. CORE ANALYSIS ENGINE (100% ASYNCHRONOUS — NO BLOCKING getInfo())
// ----------------------------------------------------------------------------
function runAnalysis() {
  var aoi = state.aoi;
  var preStart = preStartBox.getValue();
  var preEnd   = preEndBox.getValue();
  var evtStart = evtStartBox.getValue();
  var evtEnd   = evtEndBox.getValue();
  var dbThresh = SAR_THRESHOLDS[sarSelect.getValue()];

  statusLabel.setValue('Running Earth Engine analysis for ' + state.aoiLabel + '...');
  kpiAoi.setValue('Active AOI: ' + state.aoiLabel);
  kpiArea.setValue('Basin Area: Computing...');
  kpiTerrain.setValue('Elevation / Slope / TWI: Computing...');
  kpiRain.setValue('CHIRPS Total / Max 1-Day: Computing...');
  kpiHeavyDays.setValue('Heavy Rain Days (>50 mm): Computing...');
  kpiFlood.setValue('Sentinel-1 Flood Extent: Computing...');

  mapPanel.layers().reset();
  mapPanel.centerObject(aoi, 10);

  // --- A. Terrain & TWI ---
  var dem = SRTM.clip(aoi);
  var slope = ee.Terrain.slope(dem).rename('slope');
  var slopeRad = slope.multiply(Math.PI / 180).max(0.005);
  var sca = FLOW_ACC.clip(aoi).add(1).multiply(450);
  var twi = sca.divide(slopeRad.tan()).log().rename('twi');

  mapPanel.addLayer(dem, { min: 0, max: 300, palette: ['#f8fafc', '#cbd5e1', '#94a3b8', '#475569'] }, 'SRTM Elevation (m)', false);
  mapPanel.addLayer(slope, { min: 0, max: 15, palette: ['#f1f5f9', '#fde68a', '#f97316', '#b91c1c'] }, 'Terrain Slope (deg)', false);
  mapPanel.addLayer(twi, { min: 6, max: 18, palette: ['#f8fafc', '#99f6e4', '#0f766e', '#134e4a'] }, 'Topographic Wetness Index (TWI)', false);

  // --- B. JRC Global Surface Water ---
  var jrcSeason = JRC.select('seasonality').clip(aoi);
  mapPanel.addLayer(jrcSeason.selfMask(), { min: 1, max: 12, palette: ['#bae6fd', '#38bdf8', '#0284c7', '#0369a1'] }, 'JRC Water Seasonality (mo/yr)', true);

  // --- C. Sentinel-1 SAR Temporary Flood Extraction ---
  var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')
    .filterBounds(aoi)
    .filter(ee.Filter.eq('instrumentMode', 'IW'))
    .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
    .select('VV');

  var s1Pre = s1.filterDate(preStart, preEnd);
  var s1Evt = s1.filterDate(evtStart, evtEnd);

  ee.List([s1Pre.size(), s1Evt.size()]).evaluate(function(counts) {
    if (!counts || counts[0] === 0 || counts[1] === 0) {
      kpiFlood.setValue('Sentinel-1 Flood Extent: No overlapping SAR scenes in selected dates.');
      return;
    }
    var preSmooth = s1Pre.median().clip(aoi).focal_median(50, 'circle', 'meters');
    var evtSmooth = s1Evt.min().clip(aoi).focal_median(50, 'circle', 'meters');
    var diffDb = evtSmooth.subtract(preSmooth);
    var permWater = jrcSeason.gte(10).unmask(0);
    var floodMask = diffDb.lt(dbThresh).and(evtSmooth.lt(-15)).updateMask(permWater.not()).selfMask();

    mapPanel.addLayer(floodMask, { palette: ['#2563eb'] }, 'Sentinel-1 Flood Extent (' + dbThresh + ' dB)', true);

    var floodAreaImg = floodMask.multiply(ee.Image.pixelArea()).divide(1e6);
    floodAreaImg.reduceRegion({
      reducer: ee.Reducer.sum(),
      geometry: aoi,
      scale: 30,
      maxPixels: 1e9,
      bestEffort: true
    }).evaluate(function(res, err) {
      if (err || !res) {
        kpiFlood.setValue('Sentinel-1 Flood Extent: Computation limit reached (try smaller AOI).');
      } else {
        var km2 = Number(res.VV || 0);
        var ha = km2 * 100;
        kpiFlood.setValue('Sentinel-1 Flood Extent: ' + km2.toFixed(2) + ' km² (' + ha.toFixed(0) + ' ha)');
      }
    });
  });

  // --- D. HydroBASINS Context & Active AOI Outline ---
  var basinsClip = HYDROBASINS.filterBounds(aoi);
  mapPanel.addLayer(basinsClip.style({ color: '#475569', fillColor: '00000000', width: 1 }), {}, 'HydroBASINS L7 Boundaries', true);
  mapPanel.addLayer(ee.FeatureCollection([ee.Feature(aoi)]).style({ color: '#dc2626', fillColor: '00000000', width: 2.5 }), {}, 'Active AOI Boundary', true);

  // --- E. Asynchronous Area & Terrain Stats ---
  aoi.area(10).divide(1e6).evaluate(function(areaKm2) {
    if (areaKm2 !== null && areaKm2 !== undefined) {
      kpiArea.setValue('Basin Area: ' + Number(areaKm2).toFixed(2) + ' km²');
    }
  });

  var terrainStack = dem.addBands(slope).addBands(twi);
  terrainStack.reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: aoi,
    scale: 90,
    maxPixels: 1e9,
    bestEffort: true
  }).evaluate(function(stats) {
    if (stats) {
      var e = stats.elevation !== null ? Number(stats.elevation).toFixed(1) + ' m' : '—';
      var s = stats.slope !== null ? Number(stats.slope).toFixed(2) + '°' : '—';
      var t = stats.twi !== null ? Number(stats.twi).toFixed(2) : '—';
      kpiTerrain.setValue('Mean Elev: ' + e + ' · Slope: ' + s + ' · TWI: ' + t);
    }
  });

  // --- F. CHIRPS Rainfall Stats & Interactive Daily Chart ---
  var rainCol = CHIRPS.filterDate(evtStart, evtEnd).filterBounds(aoi);
  var rainTotal = rainCol.sum().rename('total_mm');
  var rainMax1d = rainCol.max().rename('max1d_mm');
  var heavyDays = rainCol.map(function(img) { return img.gt(50); }).sum().rename('heavy_days');

  rainTotal.addBands(rainMax1d).addBands(heavyDays).reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: aoi,
    scale: 5566,
    maxPixels: 1e8,
    bestEffort: true
  }).evaluate(function(rStats) {
    if (rStats) {
      var tot = rStats.total_mm !== null ? Number(rStats.total_mm).toFixed(1) : '0.0';
      var mx  = rStats.max1d_mm !== null ? Number(rStats.max1d_mm).toFixed(1) : '0.0';
      var hd  = rStats.heavy_days !== null ? Number(rStats.heavy_days).toFixed(1) : '0.0';
      kpiRain.setValue('CHIRPS Total: ' + tot + ' mm · Max 1-Day: ' + mx + ' mm');
      kpiHeavyDays.setValue('Mean Heavy Rain Days (>50 mm/day): ' + hd);
    }
    statusLabel.setValue('Analysis complete for ' + state.aoiLabel + '.');
  });

  chartContainer.clear();
  var rainChart = ui.Chart.image.series({
    imageCollection: rainCol,
    region: aoi,
    reducer: ee.Reducer.mean(),
    scale: 5566
  }).setChartType('ColumnChart').setOptions({
    title: 'Daily Basin-Mean Rainfall (CHIRPS, mm/day)',
    titleTextStyle: { fontSize: 11, color: '#0f172a' },
    hAxis: { title: 'Date', textStyle: { fontSize: 10 } },
    vAxis: { title: 'mm/day', textStyle: { fontSize: 10 } },
    legend: { position: 'none' },
    colors: ['#1d4ed8'],
    chartArea: { width: '78%', height: '65%' }
  });
  chartContainer.add(rainChart);
}

// ----------------------------------------------------------------------------
// 10. INTERACTIVE MAP EVENTS (CLICK-A-BASIN & CUSTOM POLYGON DRAW)
// ----------------------------------------------------------------------------
mapPanel.onClick(function(coords) {
  if (!state.basinPickMode) return;
  statusLabel.setValue('Looking up HydroBASINS L7 watershed...');
  var pt = ee.Geometry.Point([coords.lon, coords.lat]);
  var hit = HYDROBASINS.filterBounds(pt).first();
  hit.evaluate(function(feat) {
    if (!feat) {
      statusLabel.setValue('No HydroBASIN polygon found at clicked point—try clicking inland.');
      return;
    }
    state.aoi = ee.Feature(feat).geometry();
    state.aoiLabel = 'HydroBASIN #' + feat.properties.HYBAS_ID;
    state.basinPickMode = false;
    basinBtn.setLabel('Click Basin on Map (HydroBASINS)');
    runAnalysis();
  });
});

drawingTools.onDraw(ui.util.debounce(function() {
  var layers = drawingTools.layers();
  if (layers.length() === 0) return;
  state.aoi = layers.get(0).getEeObject();
  state.aoiLabel = 'Custom Drawn Watershed';
  drawingTools.stop();
  drawingTools.setShown(false);
  runAnalysis();
}, 300));

runAnalysis();
