const express = require('express');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
const PARAMS_FILE = path.join(DATA_DIR, 'params.json');
const SNAPSHOTS_FILE = path.join(DATA_DIR, 'snapshots.json');
const WMR_DATA_FILE = path.join(DATA_DIR, 'wmr_data.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readData(filePath, defaultData) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('读取数据失败:', e.message);
  }
  return defaultData;
}

function writeData(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('写入数据失败:', e.message);
  }
}

let params = readData(PARAMS_FILE, []);
let snapshots = readData(SNAPSHOTS_FILE, []);
let wmrData = readData(WMR_DATA_FILE, [
  { wmr: 2, fineness: 80, yield_rate: 45, viscosity: 80, note: '浓浆' },
  { wmr: 3, fineness: 100, yield_rate: 65, viscosity: 50, note: '标准' },
  { wmr: 4, fineness: 110, yield_rate: 78, viscosity: 35, note: '适中' },
  { wmr: 5, fineness: 115, yield_rate: 88, viscosity: 25, note: '稀浆' },
  { wmr: 6, fineness: 112, yield_rate: 92, viscosity: 18, note: '过稀' },
  { wmr: 8, fineness: 105, yield_rate: 95, viscosity: 12, note: '极稀' }
]);

let products = readData(PRODUCTS_FILE, [
  {
    id: 1,
    name: '豆腐',
    dynasty: '汉',
    description: '淮南王刘安发明，以石膏或卤水点浆凝固',
    min_fineness: 80,
    max_fineness: 150,
    min_wmr: 4,
    max_wmr: 6,
    min_yield: 60,
    process: '研磨→滤浆→煮浆→点浆→压制成型',
    nutrition: { protein: 8.1, fat: 3.7, carbs: 4.2, water: 82 }
  },
  {
    id: 2,
    name: '豆花',
    dynasty: '汉',
    description: '嫩豆腐，口感滑嫩，用少量凝固剂',
    min_fineness: 100,
    max_fineness: 200,
    min_wmr: 5,
    max_wmr: 8,
    min_yield: 70,
    process: '研磨→滤浆→煮浆→轻点浆→不过滤',
    nutrition: { protein: 5.0, fat: 2.1, carbs: 2.8, water: 89 }
  },
  {
    id: 3,
    name: '腐竹',
    dynasty: '唐',
    description: '豆浆煮沸后表面凝结的薄膜，晾干制成',
    min_fineness: 90,
    max_fineness: 160,
    min_wmr: 3,
    max_wmr: 5,
    min_yield: 50,
    process: '研磨→滤浆→煮浆→挑膜→晾干',
    nutrition: { protein: 44.6, fat: 21.7, carbs: 22.3, water: 7 }
  },
  {
    id: 4,
    name: '豆皮',
    dynasty: '宋',
    description: '豆浆表面凝结的薄皮，比腐竹更薄',
    min_fineness: 100,
    max_fineness: 180,
    min_wmr: 3,
    max_wmr: 5,
    min_yield: 45,
    process: '研磨→滤浆→煮浆→揭皮→叠层',
    nutrition: { protein: 41.2, fat: 19.5, carbs: 25.0, water: 9 }
  },
  {
    id: 5,
    name: '豆浆',
    dynasty: '汉',
    description: '直接饮用的豆乳，不添加凝固剂',
    min_fineness: 60,
    max_fineness: 140,
    min_wmr: 5,
    max_wmr: 10,
    min_yield: 80,
    process: '研磨→滤浆→煮浆',
    nutrition: { protein: 3.0, fat: 1.6, carbs: 1.2, water: 93 }
  },
  {
    id: 6,
    name: '豆腐乳',
    dynasty: '北魏',
    description: '豆腐经发酵腌制而成，风味独特',
    min_fineness: 80,
    max_fineness: 150,
    min_wmr: 3,
    max_wmr: 5,
    min_yield: 55,
    process: '研磨→滤浆→煮浆→点浆→压制→发酵→腌制',
    nutrition: { protein: 12.4, fat: 8.2, carbs: 5.0, water: 62 }
  },
  {
    id: 7,
    name: '千张',
    dynasty: '明',
    description: '薄豆腐皮层叠压制，质地紧实',
    min_fineness: 90,
    max_fineness: 160,
    min_wmr: 3,
    max_wmr: 5,
    min_yield: 50,
    process: '研磨→滤浆→煮浆→点浆→浇片→叠压',
    nutrition: { protein: 24.5, fat: 12.1, carbs: 8.6, water: 52 }
  }
]);

app.get('/api/params/latest', (req, res) => {
  if (params.length > 0) {
    res.json(params[params.length - 1]);
  } else {
    res.json({ 
      id: 0, mill_weight: 50, water_speed: 30,
      material_feed_rate: 10, water_material_ratio: 3.0,
      timestamp: new Date().toISOString() 
    });
  }
});

app.post('/api/params', (req, res) => {
  const { mill_weight, water_speed, material_feed_rate, water_material_ratio } = req.body;
  const newParam = {
    id: params.length + 1,
    mill_weight, water_speed,
    material_feed_rate: material_feed_rate || 10,
    water_material_ratio: water_material_ratio || (water_speed / (material_feed_rate || 10)),
    timestamp: new Date().toISOString()
  };
  params.push(newParam);
  writeData(PARAMS_FILE, params);
  res.json(newParam);
});

app.get('/api/snapshots', (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  res.json(snapshots.slice(-limit).reverse());
});

app.post('/api/snapshots', (req, res) => {
  const snap = { id: snapshots.length + 1, ...req.body, timestamp: new Date().toISOString() };
  snapshots.push(snap);
  writeData(SNAPSHOTS_FILE, snapshots);
  if (snap.water_material_ratio && snap.fineness && snap.yield_rate) {
    addWMRData(snap.water_material_ratio, snap.fineness, snap.yield_rate, snap.viscosity, `快照#${snap.id}`);
  }
  res.json(snap);
});

app.get('/api/params/history', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  res.json(params.slice(-limit).reverse());
});

app.get('/api/wmr', (req, res) => {
  res.json(wmrData.sort((a, b) => a.wmr - b.wmr));
});

app.post('/api/wmr', (req, res) => {
  const { wmr, fineness, yield_rate, viscosity, note } = req.body;
  res.json(addWMRData(wmr, fineness, yield_rate, viscosity, note));
});

function addWMRData(wmr, fineness, yield_rate, viscosity, note = '') {
  const existing = wmrData.find(d => Math.abs(d.wmr - wmr) < 0.1);
  if (existing) {
    existing.fineness = fineness;
    existing.yield_rate = yield_rate;
    existing.viscosity = viscosity;
    if (note) existing.note = note;
  } else {
    wmrData.push({ wmr, fineness, yield_rate, viscosity, note });
  }
  writeData(WMR_DATA_FILE, wmrData);
  return { wmr, fineness, yield_rate, viscosity, note };
}

app.get('/api/wmr/optimal', (req, res) => {
  const targetYield = parseFloat(req.query.yield) || 85;
  let optimal = null, minDiff = Infinity;
  wmrData.forEach(data => {
    const diff = Math.abs(data.yield_rate - targetYield);
    if (diff < minDiff) { minDiff = diff; optimal = data; }
  });
  res.json(optimal || { message: '未找到最优水料比' });
});

app.get('/api/wmr/fineness-curve', (req, res) => {
  res.json(wmrData.sort((a, b) => a.wmr - b.wmr).map(d => ({ wmr: d.wmr, fineness: d.fineness })));
});

app.get('/api/wmr/yield-curve', (req, res) => {
  res.json(wmrData.sort((a, b) => a.wmr - b.wmr).map(d => ({ wmr: d.wmr, yield_rate: d.yield_rate })));
});

app.get('/api/products', (req, res) => {
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: '产品未找到' });
  res.json(product);
});

app.post('/api/analysis', (req, res) => {
  const { fineness, water_material_ratio, yield_rate } = req.body;
  if (!fineness || !water_material_ratio || yield_rate === undefined) {
    return res.status(400).json({ error: '缺少必要参数' });
  }

  const matchedProducts = products.filter(p => {
    return fineness >= p.min_fineness && fineness <= p.max_fineness &&
           water_material_ratio >= p.min_wmr && water_material_ratio <= p.max_wmr &&
           yield_rate >= p.min_yield;
  });

  const analysis = {
    input: { fineness, water_material_ratio, yield_rate },
    matched_products: matchedProducts.map(p => ({
      id: p.id,
      name: p.name,
      dynasty: p.dynasty,
      description: p.description,
      match_score: calculateMatchScore(fineness, water_material_ratio, yield_rate, p),
      process: p.process,
      nutrition: p.nutrition
    })),
    recommendation: matchedProducts.length > 0 ? matchedProducts[0].name : '豆浆',
    optimal_wmr: findOptimalWMR(wmrData, yield_rate),
    quality_grade: getQualityGrade(fineness, yield_rate),
    suggestions: generateSuggestions(fineness, water_material_ratio, yield_rate)
  };

  res.json(analysis);
});

function calculateMatchScore(fineness, wmr, yieldRate, product) {
  const finenessScore = 1 - Math.min(1, Math.abs(fineness - (product.min_fineness + product.max_fineness) / 2) / 100);
  const wmrScore = 1 - Math.min(1, Math.abs(wmr - (product.min_wmr + product.max_wmr) / 2) / 5);
  const yieldScore = yieldRate >= product.min_yield ? 1 : yieldRate / product.min_yield;
  return Math.round((finenessScore * 0.3 + wmrScore * 0.4 + yieldScore * 0.3) * 100);
}

function findOptimalWMR(wmrData, targetYield) {
  if (wmrData.length === 0) return 5;
  const sorted = wmrData.sort((a, b) => Math.abs(a.yield_rate - targetYield) - Math.abs(b.yield_rate - targetYield));
  return sorted[0].wmr;
}

function getQualityGrade(fineness, yieldRate) {
  const score = fineness * 0.4 + yieldRate * 0.6;
  if (score >= 120) return { grade: '特等', color: '#e74c3c' };
  if (score >= 90) return { grade: '一等', color: '#f39c12' };
  if (score >= 60) return { grade: '二等', color: '#27ae60' };
  return { grade: '三等', color: '#95a5a6' };
}

function generateSuggestions(fineness, wmr, yieldRate) {
  const suggestions = [];
  if (fineness < 80) suggestions.push('细度不足，建议增加碾轮重量或延长研磨时间');
  if (fineness > 160) suggestions.push('细度极高，注意防止石磨磨损过度');
  if (wmr < 3) suggestions.push('水料比偏低，浆液粘度过高，影响出浆率');
  if (wmr > 7) suggestions.push('水料比偏高，浆液过稀，成品浓度不足');
  if (yieldRate < 50) suggestions.push('出浆率较低，建议调整水料比至4-6之间');
  if (yieldRate > 90) suggestions.push('出浆率优秀，适合制作高品质豆制品');
  if (suggestions.length === 0) suggestions.push('当前参数良好，可生产标准品质豆制品');
  return suggestions;
}

app.listen(PORT, () => {
  console.log(`石碾制浆模拟器运行在 http://localhost:${PORT}`);
  console.log(`古代豆制品数据库已加载: ${products.length} 种产品`);
  console.log(`水料比数据已加载: ${wmrData.length} 条记录`);
});
