<div align="center">

# HydroEarth-Explorer

**Public Google Earth Engine (GEE) Watershed & Flood Intelligence Web App — integrating CHIRPS Daily Rainfall, Copernicus Sentinel-1 SAR Flood Mapping, HydroSHEDS HydroBASINS, SRTM Terrain/TWI, and JRC Global Surface Water.**

<p align="center">
  <a href="https://apurv44-wre.projects.earthengine.app/view/hydroearth-explorer"><img src="https://img.shields.io/static/v1?label=Live%20GEE%20App&message=Launch%20HydroEarth-Explorer&color=1d4ed8&logo=googleearthengine&logoColor=white" alt="Launch Live GEE App" /></a>
  <a href="https://github.com/Apurv-Bharadiya/HydroEarth-Explorer/blob/main/LICENSE"><img src="https://img.shields.io/static/v1?label=License&message=MIT&color=blue" alt="MIT License" /></a>
  <a href="https://github.com/Apurv-Bharadiya/HydroEarth-Explorer/blob/main/CITATION.cff"><img src="https://img.shields.io/static/v1?label=Citation&message=CITATION.cff&color=A6CE39" alt="Citation Ready" /></a>
  <a href="https://doi.org/10.5281/zenodo.24988716"><img src="https://zenodo.org/badge/github/1489109776.svg" alt="DOI"></a>

</p>

**[Launch Live Web App (No Login Required)](https://apurv44-wre.projects.earthengine.app/view/hydroearth-explorer)** · [Capabilities](#key-capabilities) · [Public Datasets](#public-earth-engine-datasets) · [Architecture](#processing-architecture) · [Run in GEE](#run-or-customize-in-gee) · [Citation](#citation)

</div>

## Overview

**HydroEarth-Explorer** is a zero-server, cloud-native hydrology and flood-intelligence application running directly on **Google Earth Engine**. Engineers, hydrologists, and researchers can select any watershed on Earth—via quick-jump city presets, one-click **HydroBASINS Level 7** basin selection, or custom polygon drawing—and instantly compute extreme rainfall metrics, Sentinel-1 SAR temporary flood extent, and terrain wetness indices.

## Key Capabilities

- **Three Flexible AOI Modes:** Quick-jump Indian river-basin presets (Ahmedabad, Rajkot, Surat, Mumbai, Kaziranga), interactive **Click-a-Basin (HydroBASINS L7)** lookup anywhere globally, and a **Custom Polygon / Box** drawing tool.
- **Sentinel-1 SAR Flood Extraction:** Compares dry-season baseline vs. monsoon/event **Copernicus Sentinel-1 IW GRD (10 m VV)** backscatter with 50 m focal-median speckle filtering, user-selectable dB drop sensitivity (`-2.0 dB` to `-4.5 dB`), and **JRC Global Surface Water** permanent-water masking.
- **CHIRPS Extreme Rainfall Analytics:** Computes basin-mean total storm depth (mm), peak 1-day extreme rainfall (mm), heavy-rain day counts (`> 50 mm/day`), and renders an interactive daily rainfall hyetograph.
- **Terrain & Hydrological Derivatives:** Computes basin area (km²), mean elevation (m), terrain slope (°), and **Topographic Wetness Index (TWI)** from SRTM 30 m and HydroSHEDS flow accumulation.
- **100% Asynchronous Execution:** Uses non-blocking `.evaluate()` callbacks across all cloud reductions for responsive browser interaction.

## Public Earth Engine Datasets

| Dataset | Earth Engine Catalog ID | Resolution | Role in App |
| :--- | :--- | :---: | :--- |
| **CHIRPS Daily** | `UCSB-CHG/CHIRPS/DAILY` | ~5.5 km | Daily rainfall hyetograph, total depth & 1-day peak |
| **Copernicus Sentinel-1** | `COPERNICUS/S1_GRD` | 10 m | Pre- vs. event VV backscatter flood detection |
| **WWF HydroBASINS L7** | `WWF/HydroSHEDS/v1/Basins/hybas_7` | Vector | Interactive click-a-basin watershed delineation |
| **SRTM DEM v3** | `USGS/SRTMGL1_003` | 30 m | Elevation and terrain slope computation |
| **HydroSHEDS Flow Acc.** | `WWF/HydroSHEDS/15ACC` | 15 arc-sec | Contributing area for Topographic Wetness Index (TWI) |
| **JRC Surface Water v1.4** | `JRC/GSW1_4/GlobalSurfaceWater` | 30 m | Permanent-water masking (`seasonality >= 10 mo/yr`) |

## Processing Architecture

```mermaid
flowchart LR
    A["User AOI Selection<br/>(Preset / Click HydroBASIN / Draw)"] --> B["CHIRPS Daily<br/>Rainfall Stats & Hyetograph"]
    A --> C["Sentinel-1 IW GRD<br/>Speckle Filter & VV Change"]
    A --> D["SRTM 30m + HydroSHEDS<br/>Elev, Slope & TWI"]
    E["JRC Surface Water<br/>(Seasonality >= 10 mo)"] --> C
    C --> F["Temporary Flood Extent<br/>(km² & ha)"]
    B --> G["Live GEE Sidebar KPIs<br/>& Interactive Map"]
    D --> G
    F --> G
```

## Run or Customize in GEE

1. Open the [live public app](https://apurv44-wre.projects.earthengine.app/view/hydroearth-explorer) directly in any browser—no Earth Engine account needed.
2. To customize or extend the code, copy `src/HydroEarth_Explorer.js` into the [Google Earth Engine Code Editor](https://code.earthengine.google.com/) and click **Run**.

## Citation

Click **"Cite this repository"** in the GitHub sidebar or use `CITATION.cff`.

## Author & License

Built by **Apurv Bharadiya** (M.E. Water Resources Engineering, L.D. College of Engineering, Ahmedabad) — **[ORCID](https://orcid.org/0009-0009-1556-0899)** · **[Google Scholar](https://scholar.google.com/citations?hl=en&user=_5eaeHAAAAAJ)** · **[ResearchGate](https://www.researchgate.net/profile/Apurv-Bharadiya?ev=hdr_xprf)** · **[LinkedIn](https://www.linkedin.com/in/apurv-bharadiya)**.  
Released under the MIT License.
