import JSZip from 'jszip';
import * as XLSX from 'xlsx';

/**
 * Universal element finder that handles XML namespace prefixes (c:, a:, w:, etc.)
 */
function findNodes(parent, localName) {
  if (!parent) return [];
  const results = [];
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    const node = all[i];
    if (
      node.localName === localName ||
      node.nodeName === localName ||
      node.nodeName.endsWith(':' + localName)
    ) {
      results.push(node);
    }
  }
  return results;
}

function findNode(parent, localName) {
  return findNodes(parent, localName)[0] || null;
}

/**
 * Parses all DrawingML charts present in a .docx (OOXML) file.
 * Returns an array of standardized chart objects ready for SVG rendering.
 */
export async function extractChartsFromDocx(arrayBuffer) {
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const chartFileNames = Object.keys(zip.files).filter((name) =>
      /^word\/charts\/chart\d+\.xml$/i.test(name)
    );

    if (chartFileNames.length === 0) {
      return [];
    }

    const charts = [];

    for (const fileName of chartFileNames) {
      try {
        const xmlText = await zip.files[fileName].async('text');
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, 'application/xml');

        // 1. Chart Title
        let title = '';
        const titleNode = findNode(xmlDoc, 'title');
        if (titleNode) {
          const tNodes = findNodes(titleNode, 'v').concat(findNodes(titleNode, 't'));
          if (tNodes.length > 0) {
            title = tNodes.map((n) => n.textContent?.trim()).filter(Boolean).join(' ');
          }
        }

        // 2. Chart Type Detection
        let chartType = 'column'; // 'column' | 'bar' | 'line' | 'pie'
        let plotChartNode = null;

        const barChart = findNode(xmlDoc, 'barChart');
        const lineChart = findNode(xmlDoc, 'lineChart');
        const pieChart = findNode(xmlDoc, 'pieChart') || findNode(xmlDoc, 'doughnutChart');
        const areaChart = findNode(xmlDoc, 'areaChart');

        if (barChart) {
          plotChartNode = barChart;
          const barDir = findNode(barChart, 'barDir');
          const dirVal = barDir?.getAttribute('val');
          chartType = dirVal === 'bar' ? 'bar' : 'column';
        } else if (lineChart) {
          plotChartNode = lineChart;
          chartType = 'line';
        } else if (pieChart) {
          plotChartNode = pieChart;
          chartType = 'pie';
        } else if (areaChart) {
          plotChartNode = areaChart;
          chartType = 'column';
        } else {
          plotChartNode = findNode(xmlDoc, 'plotArea');
        }

        if (!plotChartNode) continue;

        // 3. Series Extraction
        const serNodes = findNodes(plotChartNode, 'ser');
        const rawSeries = [];
        const categoryMap = new Map(); // idx (number) -> label

        serNodes.forEach((serNode, serIdx) => {
          // Series Name
          let name = `Series ${serIdx + 1}`;
          const txNode = findNode(serNode, 'tx');
          if (txNode) {
            const vNodes = findNodes(txNode, 'v').concat(findNodes(txNode, 't'));
            const text = vNodes.map((n) => n.textContent?.trim()).filter(Boolean).join(' ');
            if (text) name = text;
          }

          // Series Color (if explicitly defined in XML)
          let color = null;
          const srgbClr = findNode(serNode, 'srgbClr');
          if (srgbClr) {
            const val = srgbClr.getAttribute('val');
            if (val) color = `#${val}`;
          }

          // Categories (<c:cat>)
          const catNode = findNode(serNode, 'cat');
          if (catNode) {
            const ptNodes = findNodes(catNode, 'pt');
            ptNodes.forEach((pt, pIdx) => {
              const rawIdx = pt.getAttribute('idx') ?? pt.getAttribute('ptIdx') ?? pIdx;
              const idx = parseInt(rawIdx, 10);
              const v = findNode(pt, 'v') || findNode(pt, 't');
              const text = v ? v.textContent?.trim() : `Category ${idx + 1}`;
              if (!isNaN(idx) && text) {
                categoryMap.set(idx, text);
              }
            });
          }

          // Values (<c:val>)
          const valNode = findNode(serNode, 'val');
          const valuePoints = new Map(); // idx (number) -> number
          if (valNode) {
            const ptNodes = findNodes(valNode, 'pt');
            ptNodes.forEach((pt, pIdx) => {
              const rawIdx = pt.getAttribute('idx') ?? pt.getAttribute('ptIdx') ?? pIdx;
              const idx = parseInt(rawIdx, 10);
              const v = findNode(pt, 'v');
              const num = v ? parseFloat(v.textContent?.trim()) : 0;
              if (!isNaN(idx)) {
                valuePoints.set(idx, isNaN(num) ? 0 : num);
              }
            });
          }

          rawSeries.push({
            name,
            color,
            valuePoints,
          });
        });

        // 4. Normalize Categories in sorted numerical index order
        const sortedCategoryIndices = Array.from(categoryMap.keys()).sort((a, b) => a - b);
        let categories = sortedCategoryIndices.map((idx) => categoryMap.get(idx));

        // If categories were not indexed or empty, fallback
        if (categories.length === 0) {
          let maxCount = 0;
          rawSeries.forEach((s) => {
            if (s.valuePoints.size > maxCount) maxCount = s.valuePoints.size;
          });
          categories = Array.from({ length: maxCount }, (_, i) => `Row ${i + 1}`);
        }

        // Align values array for each series to match categories order
        const series = rawSeries.map((s) => {
          const values = sortedCategoryIndices.map((idx) => s.valuePoints.get(idx) ?? 0);
          return {
            name: s.name,
            color: s.color,
            values,
          };
        });

        if (series.length > 0) {
          charts.push({
            fileName,
            title,
            type: chartType,
            categories,
            series,
          });
        }
      } catch (err) {
        console.warn(`extractChartsFromDocx: failed to parse ${fileName}`, err);
      }
    }

    return charts;
  } catch (err) {
    console.warn('extractChartsFromDocx failed', err);
    return [];
  }
}
