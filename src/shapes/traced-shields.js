// Shape generators baked from potrace-traced reference silhouettes
// (see scripts/trace-grid.js and reference/traced/ref-10_msg49/).
//
// Each raw path is normalized at module load — bbox-fit + center inside
// (size - padding*2). The shape generator then re-emits the normalized path
// scaled to the current size, so users still get the standard `padding`
// control without us re-tracing or hand-tuning Bezier coordinates.

import svgpath from "svgpath";
import { svgPathBbox } from "svg-path-bbox";
import { defaultBbox } from "./bbox.js";

function makeTracedShape(rawD) {
  const [x0, y0, x1, y1] = svgPathBbox(rawD);
  const srcW = x1 - x0;
  const srcH = y1 - y0;
  return function generate(size, opts) {
    const padding = opts.padding;
    const targetW = size - padding * 2;
    const targetH = size - padding * 2;
    const scale = Math.min(targetW / srcW, targetH / srcH);
    // After translate(-x0,-y0).scale(scale), the path's bbox is
    // (0,0)..(srcW*scale, srcH*scale). Shift it into the padded box and
    // center it.
    const tx = padding + (targetW - srcW * scale) / 2;
    const ty = padding + (targetH - srcH * scale) / 2;
    return svgpath(rawD)
      .translate(-x0, -y0)
      .scale(scale)
      .translate(tx, ty)
      .round(2)
      .toString();
  };
}

// r04c02 — triple-horned crown: corner peaks plus a central spike.
const TRI_HORN_D = "M 17.434 19.033 C 26.207 28.412, 28.705 38.751, 25.493 52.391 C 23.721 59.918, 23.721 59.918, 26.846 63.477 C 30.884 68.077, 31.440 70.578, 30.489 79.860 C 28.449 99.762, 30.509 103.504, 51.491 117.994 C 61.166 124.675, 65.417 128.518, 68.750 133.596 C 69.979 135.468, 70.021 135.468, 71.250 133.596 C 74.586 128.514, 78.839 124.672, 88.561 117.958 C 107.501 104.878, 112.535 97.385, 110.078 85.927 C 107.695 74.816, 108.758 68.166, 113.779 62.782 C 116.314 60.063, 116.314 60.063, 114.524 52.464 C 111.294 38.746, 113.775 28.431, 122.566 19.033 C 128.295 12.908, 128.138 12.893, 110 17.855 C 96.500 21.549, 96.500 21.549, 96.705 24.524 C 96.818 26.161, 96.975 28.973, 97.055 30.773 C 97.373 37.953, 89.992 43.213, 82.675 41.021 C 78.936 39.901, 78.607 39.989, 75.579 42.923 C 71.556 46.823, 68.444 46.823, 64.421 42.923 C 61.372 39.968, 61.086 39.894, 57.221 41.052 C 48.617 43.630, 40.542 35.600, 43.111 27.022 C 44.709 21.689, 44.851 21.784, 28.939 17.581 C 11.750 13.042, 11.822 13.033, 17.434 19.033";

// r03c00 — scrolled mantling: hooked corner curls + central dip.
const SCROLLED_D = "M 76.364 26.427 C 73.013 28.718, 69.173 29.099, 65.382 27.515 C 61.770 26.006, 61.721 26.019, 57.863 29.505 C 55.705 31.455, 51.944 33.558, 49.397 34.239 C 44.898 35.442, 44.824 35.528, 45.373 38.913 C 46.193 43.965, 47.882 45.286, 51.781 43.926 C 57.061 42.086, 57.745 43.479, 52.943 46.293 C 46.025 50.348, 40.359 52, 33.374 52 C 25.861 52, 25.792 52.180, 28.940 63.542 C 36.140 89.522, 56.955 119.894, 76.088 132.335 C 87.258 139.598, 130 77.885, 130 54.494 C 130 52.347, 129.541 52.189, 122.250 51.830 C 114.430 51.444, 106.302 48.590, 101.500 44.542 C 99.569 42.914, 99.620 42.879, 103 43.518 C 108.982 44.647, 109.382 44.568, 110.623 42 C 113.159 36.751, 112.836 36.007, 107.183 34.077 C 104.258 33.079, 100.429 30.870, 98.673 29.168 C 95.482 26.075, 95.482 26.075, 90.901 27.722 C 86.494 29.307, 86.167 29.289, 82.275 27.260 C 78.881 25.491, 77.928 25.357, 76.364 26.427";

// r06c00 — cleric collar: lobed shoulders with a deep central neck.
const CLERIC_D = "M 71.500 22.528 C 68.200 23.791, 62.682 25.142, 59.237 25.530 C 53.305 26.198, 52.828 26.454, 50.211 30.368 C 48.639 32.720, 45.212 35.793, 42.258 37.500 C 36.152 41.029, 36.159 41.005, 39.906 44.752 C 45.650 50.496, 46.109 56.222, 41.900 69.627 C 34.270 93.926, 38.733 106.979, 57.613 115.583 C 61.572 117.388, 67.825 120.694, 71.508 122.932 C 79.416 127.736, 78.614 127.626, 83.172 124.529 C 85.172 123.170, 91.817 119.511, 97.938 116.398 C 118.661 105.860, 122.953 94.962, 115.625 71.492 C 110.999 56.677, 111.335 50.511, 117.081 44.765 C 120.842 41.004, 120.851 41.030, 114.742 37.500 C 111.800 35.800, 108.362 32.720, 106.804 30.391 C 104.266 26.594, 103.626 26.231, 98.375 25.614 C 95.250 25.247, 89.378 23.834, 85.326 22.473 C 81.273 21.113, 77.855 20.052, 77.729 20.116 C 77.603 20.179, 74.800 21.265, 71.500 22.528";

// r03c04 — fleur: twin-peaked diamond with symmetric curved body to point.
const FLEUR_D = "M 46.879 20.170 C 43.159 25.395, 36.497 28.421, 28.871 28.351 C 22.346 28.291, 22.083 28.385, 20.923 31.185 C 20.263 32.778, 18.436 35.859, 16.862 38.032 C 13.824 42.226, 13.304 44.452, 15.104 45.564 C 19.813 48.475, 21.349 62.765, 18 72.500 C 11.955 90.071, 17.795 101.059, 38.955 111.928 C 48.703 116.935, 53.091 120.271, 56.120 124.977 C 57.714 127.454, 57.714 127.454, 59.393 124.207 C 61.409 120.308, 67.108 116.002, 76.285 111.444 C 90.384 104.441, 97.233 97.296, 98.603 88.161 C 99.296 83.544, 98.844 80.593, 95.472 67.717 C 93.378 59.718, 94.379 52.850, 98.529 46.742 C 101.432 42.470, 101.533 41.687, 99.406 39.922 C 98.529 39.194, 96.513 36.326, 94.927 33.549 C 92.043 28.500, 92.043 28.500, 85.771 28.439 C 78.435 28.367, 72.730 25.844, 68.480 20.794 C 64.437 15.989, 50.150 15.576, 46.879 20.170";

// r04c03 — devil-eared: twin sharp horns at top corners with a concave dip
// between them. More aggressive than tri-horn (which has three peaks).
const DEVIL_EARED_D = "M 30.447 23.277 C 29.539 25.643, 31.746 35.066, 34.014 38.507 C 37.879 44.370, 35.779 45.130, 29.186 40.253 C 27.364 38.904, 25.129 36.242, 24.220 34.336 C 21.929 29.530, 20 32.236, 20 40.257 C 20 47.119, 20.833 49.045, 26.229 54.652 C 31.167 59.784, 31.906 64.326, 29.610 75.429 C 25.481 95.395, 29.030 102.008, 49.307 112.124 C 54.913 114.922, 60.480 118.111, 61.677 119.211 C 63.855 121.212, 63.855 121.212, 67.177 118.713 C 69.005 117.339, 75.023 113.956, 80.552 111.197 C 99.517 101.732, 102.351 95.266, 97.965 71.475 C 96.330 62.605, 97.019 59.963, 102.491 54.113 C 107.558 48.696, 109.204 43.454, 107.922 36.819 C 107.463 34.443, 107.068 32.163, 107.044 31.750 C 106.961 30.321, 105 31.007, 105 32.465 C 105 35.634, 93.872 45.205, 92.168 43.501 C 91.961 43.294, 92.975 40.707, 94.421 37.752 C 96.852 32.782, 99.073 22, 97.666 22 C 97.328 22, 95.054 23.999, 92.611 26.441 C 88.872 30.180, 86.774 31.297, 79.335 33.504 C 74.476 34.946, 69.089 36.816, 67.364 37.659 C 64.852 38.887, 63.785 38.955, 62.003 38.002 C 60.780 37.347, 56.633 35.939, 52.787 34.874 C 43.647 32.341, 38.239 29.511, 34.281 25.190 C 31.675 22.346, 30.944 21.981, 30.447 23.277";

// r02c01 — heraldic spire: angular sloped shoulders dropping to a sharp
// central point. Sleek medieval European feel — distinct from heater
// (rounded shoulders) or French (curved sides).
const HERALDIC_SPIRE_D = "M 54 26.543 C 41.625 28.951, 31.387 30.938, 31.250 30.960 C 30.192 31.128, 31.671 34.081, 35.500 39.448 C 40 45.754, 40 45.754, 40 68.463 C 40 91.173, 40 91.173, 58.200 109.836 C 68.211 120.101, 77.144 128.635, 78.052 128.800 C 79.095 128.990, 86.387 122.225, 97.851 110.434 C 116 91.767, 116 91.767, 116.015 69.634 C 116.031 45.657, 115.775 46.941, 122.416 37.542 C 124.570 34.494, 126.089 31.756, 125.792 31.458 C 125.210 30.877, 79.219 21.945, 77.519 22.083 C 76.959 22.129, 66.375 24.136, 54 26.543";

// Hand-built in a vector editor (test-renders/human built/*.svg) — minimal
// anchor points placed where geometry transitions, smooth cubic Beziers
// between, mirror-symmetric by construction. Lowercase-relative commands
// preserved from the source. makeTracedShape() handles bbox-fit + center
// normalization into Badge Forge's 300×300 viewBox with the padding control.

// Cartouche — baroque ornate frame with curled top accents, scalloped
// shoulders, and a soft rounded bottom point.
const CARTOUCHE_D = "M245,9.71c2.72,33,33.45,53.53,58.52,47.32,21.36-5.29,37.9-29.81,33.57-57,26.17,9.3,41.79,22.24,51.37,32.76,11.69,12.84,15,22.73,28.07,31,15.49,9.81,33.11,10.07,46,8.61l27.51,34a73.4,73.4,0,0,0-26.56,10.92c-35.26,23.8-38,74-41,128.23-2,36.93-3.62,72.86,12.94,116.09a228.65,228.65,0,0,0,34.79,60.67,177.52,177.52,0,0,1-59.6,54.65,26,26,0,0,1-12.78,3.33H352a27.6,27.6,0,0,1-12.44,25c-12.67,8.22-26.18,2-26.93,1.68l-.27,26.69a111.46,111.46,0,0,0-45.3,11.06A109.66,109.66,0,0,0,245,559a109.66,109.66,0,0,0-22.11-14.29,111.46,111.46,0,0,0-45.31-11.06L177.3,507c-.74.35-14.26,6.54-26.92-1.68a27.6,27.6,0,0,1-12.44-25H92.19a26,26,0,0,1-12.77-3.33,177.52,177.52,0,0,1-59.6-54.65,228.65,228.65,0,0,0,34.79-60.67c16.55-43.23,15-79.16,12.94-116.09-3-54.27-5.73-104.43-41-128.23A73.4,73.4,0,0,0,0,106.38l27.51-34C40.35,73.86,58,73.6,73.46,63.79c13.11-8.3,16.38-18.19,28.07-31C111.1,22.24,126.73,9.3,152.9,0c-4.33,27.22,12.2,51.74,33.57,57C211.54,63.24,242.26,42.72,245,9.71Z";

// Twin Spire — pointed twin upper protrusions with curled scrolls at the
// shoulders and a multi-lobe scalloped bottom.
const TWIN_SPIRE_D = "M251.73,593a116.88,116.88,0,0,1,88.18-56.63c-7.39-17.36-.6-34.39,10.37-38.75,10-4,20.9,3.5,22.12,4.37,3.28,1.89,33.59,18.74,66.88,4.31,24.74-10.72,41.7-34.65,44.23-62.16-7,.26-17.14-.42-27.11-5.66-41.29-21.73-36.85-99.2-34.38-142.38,2.6-45.31,6.51-113.7,46.13-129.59,12.75-5.11,25.62-3.35,34.5-1.06a147.42,147.42,0,0,0-51.1-78.88c-19.83,14.17-46.15,12.66-62.32-2.4-13-12.07-17.77-31.31-12.51-49.37L325.75,0c9.14,27-.95,55.41-22.24,68-23.83,14-50.19,1.39-52.18.4-2,1-28.36,13.63-52.18-.4-21.3-12.55-31.39-41-22.25-68l-51,34.79c5.26,18.06.46,37.3-12.51,49.37-16.17,15.06-42.49,16.57-62.32,2.4A147.57,147.57,0,0,0,0,165.44c8.88-2.29,21.76-4.05,34.5,1.06C74.12,182.39,78,250.78,80.63,296.09c2.47,43.18,6.91,120.65-34.38,142.38-10,5.24-20.08,5.92-27.1,5.66,2.52,27.51,19.48,51.44,44.22,62.16,33.29,14.43,63.6-2.42,66.88-4.31,1.22-.87,12.16-8.34,22.12-4.37,11,4.36,17.76,21.39,10.37,38.75A116.88,116.88,0,0,1,250.92,593Z";

// Crested — small central peak top with scrolled shoulders and a tapered
// heater-style bottom point.
const CRESTED_D = "M430,332.5c15.11,36.91,35.47,60.55,26.16,92.77C449,450.06,428.58,465,419.36,471.78,384,497.67,357.22,487.94,312.17,506c-17.45,7-42.54,20.15-69.22,47.09C216.26,526.18,191.17,513,173.73,506c-45.06-18.09-71.87-8.36-107.19-34.25-9.23-6.76-29.65-21.72-36.81-46.51-9.31-32.22,11-55.86,26.15-92.77,33.73-82.37,25.13-191.26-24.8-227A75.77,75.77,0,0,0,0,92.77,175.54,175.54,0,0,0,22.24,72.35a176.31,176.31,0,0,0,17.6-22.66,264.48,264.48,0,0,0,83.33,12.75c32-.34,63.31-.66,90.2-22.25C229.62,27.14,238.32,11.07,243,0c4.62,11.07,13.32,27.14,29.58,40.19,26.88,21.59,58.22,21.91,90.2,22.25a264.46,264.46,0,0,0,83.32-12.75,176.31,176.31,0,0,0,17.6,22.66A175.56,175.56,0,0,0,485.9,92.77a75.72,75.72,0,0,0-31.08,12.68C404.88,141.24,396.28,250.13,430,332.5Z";

// Bracketed — clean shield with bracketed top corners + small center peak
// and a sharp bottom point.
const BRACKETED_D = "M233.81,562.11c23.71-35.22,48.52-50.4,67-57.72,31.3-12.42,49.74-4.41,88.34-22.1,16.87-7.72,36.1-16.54,49.62-36.13,24.16-35,12.26-78.69,9.17-89a1139.42,1139.42,0,0,1-17.8-163.42c-1.65-46.88.11-83.36,18.34-122.42a203.68,203.68,0,0,1,16.72-29.26H293.34a19.81,19.81,0,0,1-6-.94,104.3,104.3,0,0,1-30.47-15.65A104.19,104.19,0,0,1,232.59,0a104.19,104.19,0,0,1-24.27,25.48,104.06,104.06,0,0,1-30.47,15.65,19.81,19.81,0,0,1-6,.94H0A204.54,204.54,0,0,1,16.73,71.33c18.22,39.06,20,75.54,18.33,122.42A1140.64,1140.64,0,0,1,17.27,357.17c-3.09,10.3-15,54,9.16,89C40,465.75,59.19,474.57,76.05,482.29c38.6,17.69,57.05,9.68,88.34,22.1,18.46,7.32,43.27,22.5,67,57.72Z";

// Pointed Crest — heraldic escutcheon: central top peak flanked by small corner
// horns, concave waisted sides, sharp bottom point.
const POINTED_CREST_D = "M235.26,0,446.71,60.19q11.91,20.73,23.81,41.46a363.83,363.83,0,0,0-38.8,126.11c-9.34,80.74,11,144.91,23.81,177.28A425.91,425.91,0,0,1,235.92,557.62H234.6A425.91,425.91,0,0,1,15,405c12.86-32.37,33.15-96.54,23.82-177.28A363.81,363.81,0,0,0,0,101.65Q11.91,80.92,23.81,60.19L235.26,0";

// Bell Crest — rounded shield with a small top peak, full bell shoulders and
// scrolled curls down the lower sides to a soft bottom.
const BELL_CREST_D = "M253.34,0,459.41,52.4c37.26,9.48,57.21,45.88,42.32,77.84a332,332,0,0,0-28.48,97.53,326.16,326.16,0,0,0,9.33,128.9c-28.51,25.34-40.35,62.15-30.41,97a464.94,464.94,0,0,1-51,38.72c-56,36.81-110.19,55.48-147.09,65.27H252.6c-36.9-9.79-91.07-28.46-147.09-65.27a464.94,464.94,0,0,1-51-38.72c9.94-34.81-1.9-71.62-30.41-97a326.16,326.16,0,0,0,9.33-128.9A332.34,332.34,0,0,0,5,130.24C-9.93,98.28,10,61.88,47.28,52.4L253.34,0";

// Roundel Plate — landscape nameplate: central roundel with stepped bracket
// tabs extending out each side.
const ROUNDEL_PLATE_D = "M693.18,146V392.43h-68.1v52.43H552.19a272.75,272.75,0,0,1-411.21,0H68.09V392.43H0V146H68.09V93.51H141a272.79,272.79,0,0,1,411.21,0h72.89V146Z";

// Marquee — landscape plaque: arched center top, stepped corner brackets and a
// broad pointed bottom.
const MARQUEE_D = "M343.43,565a449.84,449.84,0,0,1,134-54,442.23,442.23,0,0,1,106.8-10.38V447.08l102.61-18.85V130.88L584.24,114.22V61.77A409.84,409.84,0,0,1,457.55,49.21,409.84,409.84,0,0,1,343.43,0,410.06,410.06,0,0,1,229.3,49.21,409.84,409.84,0,0,1,102.61,61.77v52.45L0,130.88V428.23l102.61,18.85v53.49A442.23,442.23,0,0,1,209.41,511,450,450,0,0,1,343.43,565Z";

// Wave Frame — landscape banner with mirrored ogee waves top and bottom rising
// to a center crest, small bracket tabs at the sides.
const WAVE_FRAME_D = "M866.59,269.43A347.7,347.7,0,0,1,857,350.16H774.86v52.57a335.78,335.78,0,0,0-42,0c-44.56,2.85-76.15,14.7-98,26.27-19,10.08-49.16,29.78-76.41,50.5-30.65,23.32-46.71,39.65-77.48,50.23a154.8,154.8,0,0,1-102.1,0c-30.77-10.58-46.84-26.91-77.49-50.23C274.17,458.78,244,439.08,225,429c-21.83-11.57-53.42-23.42-98-26.27a335.78,335.78,0,0,0-42,0V350.16H12.9a260.48,260.48,0,0,1,0-161.93H85V135.68a335.14,335.14,0,0,0,42,0c44.56-2.85,76.18-14.7,98-26.29,19-10.06,49.16-29.76,76.4-50.5,30.65-23.32,46.72-39.65,77.49-50.23a154.8,154.8,0,0,1,102.1,0c30.77,10.58,46.83,26.91,77.48,50.23,27.25,20.74,57.4,40.44,76.41,50.5,21.82,11.59,53.45,23.44,98,26.29a335.31,335.31,0,0,0,42,0v52.55H857A347.41,347.41,0,0,1,866.59,269.43Z";

export const tracedShields = [
  {
    id: "tri-horn",
    label: "Tri-Horn",
    category: "traced",
    icon: "⚔",
    generate: makeTracedShape(TRI_HORN_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 24 },
    params: ["padding"],
  },
  {
    id: "scrolled",
    label: "Scrolled",
    category: "traced",
    icon: "✜",
    generate: makeTracedShape(SCROLLED_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "cleric",
    label: "Cleric Collar",
    category: "traced",
    icon: "⚜",
    generate: makeTracedShape(CLERIC_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "fleur",
    label: "Fleur",
    category: "traced",
    icon: "❀",
    generate: makeTracedShape(FLEUR_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "cartouche",
    label: "Cartouche",
    category: "traced",
    icon: "◈",
    generate: makeTracedShape(CARTOUCHE_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "twin-spire",
    label: "Twin Spire",
    category: "traced",
    icon: "✥",
    generate: makeTracedShape(TWIN_SPIRE_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "crested",
    label: "Crested",
    category: "traced",
    icon: "❖",
    generate: makeTracedShape(CRESTED_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "bracketed",
    label: "Bracketed",
    category: "traced",
    icon: "⛩",
    generate: makeTracedShape(BRACKETED_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "devil-eared",
    label: "Devil-Eared",
    category: "traced",
    icon: "⛧",
    generate: makeTracedShape(DEVIL_EARED_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 24 },
    params: ["padding"],
  },
  {
    id: "heraldic-spire",
    label: "Heraldic Spire",
    category: "traced",
    icon: "▽",
    generate: makeTracedShape(HERALDIC_SPIRE_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "pointed-crest",
    label: "Pointed Crest",
    category: "traced",
    icon: "✦",
    generate: makeTracedShape(POINTED_CREST_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "bell-crest",
    label: "Bell Crest",
    category: "traced",
    icon: "❂",
    generate: makeTracedShape(BELL_CREST_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "roundel-plate",
    label: "Roundel Plate",
    category: "traced",
    icon: "◉",
    generate: makeTracedShape(ROUNDEL_PLATE_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "marquee",
    label: "Marquee",
    category: "traced",
    icon: "⬡",
    generate: makeTracedShape(MARQUEE_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
  {
    id: "wave-frame",
    label: "Wave Frame",
    category: "traced",
    icon: "❉",
    generate: makeTracedShape(WAVE_FRAME_D),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  },
];
