// API endpoint do obliczania kosztów wysyłki
// Implementuje algorytm FFD z plugina WordPress

const BOXES = [
  // KURIER DO DOMU
  { name: 'InPost Kurier A', courier: 'inpost', length: 640, width: 380, height: 80, weight_max: 25, price: 16.99 },
  { name: 'InPost Kurier B', courier: 'inpost', length: 640, width: 380, height: 190, weight_max: 25, price: 18.99 },
  { name: 'InPost Kurier C', courier: 'inpost', length: 640, width: 380, height: 410, weight_max: 25, price: 20.99 },
  
  { name: 'DHL Kurier S', courier: 'dhl', length: 640, width: 380, height: 80, weight_max: 25, price: 17.99 },
  { name: 'DHL Kurier M', courier: 'dhl', length: 640, width: 380, height: 190, weight_max: 25, price: 19.99 },
  { name: 'DHL Kurier L', courier: 'dhl', length: 640, width: 380, height: 410, weight_max: 25, price: 21.99 },
  
  { name: 'DPD Kurier S', courier: 'dpd', length: 640, width: 380, height: 80, weight_max: 25, price: 15.99 },
  { name: 'DPD Kurier M', courier: 'dpd', length: 640, width: 380, height: 190, weight_max: 25, price: 17.99 },
  { name: 'DPD Kurier L', courier: 'dpd', length: 640, width: 380, height: 410, weight_max: 25, price: 19.99 },
  
  // PACZKOMATY
  { name: 'InPost Paczkomat A', courier: 'inpost_paczkomat', length: 640, width: 380, height: 80, weight_max: 25, price: 13.99 },
  { name: 'InPost Paczkomat B', courier: 'inpost_paczkomat', length: 640, width: 380, height: 190, weight_max: 25, price: 15.99 },
  { name: 'InPost Paczkomat C', courier: 'inpost_paczkomat', length: 640, width: 380, height: 410, weight_max: 25, price: 17.99 },
  
  { name: 'DHL Box S', courier: 'dhl_box', length: 460, width: 360, height: 80, weight_max: 25, price: 14.99 },
  { name: 'DHL Box M', courier: 'dhl_box', length: 460, width: 360, height: 190, weight_max: 25, price: 16.99 },
  
  { name: 'DPD Pickup S', courier: 'dpd_pickup', length: 500, width: 380, height: 80, weight_max: 25, price: 13.99 },
  { name: 'DPD Pickup M', courier: 'dpd_pickup', length: 500, width: 380, height: 190, weight_max: 25, price: 15.99 },
  
  // EUROPA/ŚWIAT
  { name: 'InPost Europa', courier: 'inpost_europa', length: 640, width: 380, height: 410, weight_max: 30, price: 42.00 },
  { name: 'DHL Europa', courier: 'dhl_europa', length: 600, width: 400, height: 400, weight_max: 30, price: 45.00 },
  { name: 'DPD Europa', courier: 'dpd_europa', length: 600, width: 400, height: 400, weight_max: 30, price: 48.00 },
];

// Generuj wszystkie możliwe rotacje przedmiotu
function getRotations(item) {
  const { l, w, h } = item;
  return [
    { l, w, h },
    { l: l, w: h, h: w },
    { l: w, w: l, h },
    { l: w, w: h, h: l },
    { l: h, w: l, h: w },
    { l: h, w, h: l },
  ];
}

// Algorytm FFD (First Fit Decreasing) pakowania
function ffdPack(items, boxes) {
  // Sortuj przedmioty od największych (według objętości)
  items.sort((a, b) => (b.l * b.w * b.h) - (a.l * a.w * a.h));
  
  const bins = [];
  
  for (const item of items) {
    let placed = false;
    
    // Próbuj umieścić w istniejącym pudełku
    for (const bin of bins) {
      const itemVol = item.l * item.w * item.h;
      
      // Sprawdź ograniczenia
      if (bin.vol + itemVol > bin.box_vol) continue;
      if (bin.weight + item.g > bin.box.weight_max) continue;
      
      // Próbuj wszystkie rotacje
      for (const rotation of getRotations(item)) {
        if (rotation.l <= bin.box.length &&
            rotation.w <= bin.box.width &&
            rotation.h <= bin.box.height) {
          
          bin.items.push(item);
          bin.weight += item.g;
          bin.vol += itemVol;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    
    // Jeśli nie zmieścił się w żadnym pudełku, stwórz nowe
    if (!placed) {
      let boxFound = false;
      
      for (const box of boxes) {
        const itemVol = item.l * item.w * item.h;
        const boxVol = box.length * box.width * box.height;
        
        for (const rotation of getRotations(item)) {
          if (rotation.l <= box.length &&
              rotation.w <= box.width &&
              rotation.h <= box.height &&
              item.g <= box.weight_max &&
              itemVol <= boxVol) {
            
            bins.push({
              box,
              items: [item],
              weight: item.g,
              vol: itemVol,
              box_vol: boxVol,
              cost: box.price,
            });
            boxFound = true;
            break;
          }
        }
        if (boxFound) break;
      }
    }
  }
  
  return bins;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { items, deliveryType = 'home' } = req.body;

    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Invalid items data' });
    }

    // Konwertuj produkty na format algorytmu (mm i gramy)
    const processedItems = [];
    
    for (const item of items) {
      const qty = item.quantity || 1;
      
      // Domyślne wymiary jeśli nie podane (mm)
      let length = (item.length || 10) * 10; // cm -> mm
      let width = (item.width || 10) * 10;
      let height = (item.height || 1) * 10;
      let weight = (item.weight || 0.1) * qty; // kg

      // Minimalne wartości
      if (length <= 0) length = 100; // 10cm
      if (width <= 0) width = 100;
      if (height <= 0) height = 10; // 1cm
      if (weight <= 0) weight = 0.1;

      processedItems.push({
        l: Math.max(1, length),
        w: Math.max(1, width), 
        h: Math.max(1, height * qty), // wysokość * ilość (ułożenie)
        g: Math.max(0.01, weight),
        original: item
      });
    }

    // Filtruj pudełka według typu dostawy
    let filteredBoxes = BOXES;
    switch(deliveryType) {
      case 'parcel_locker':
        filteredBoxes = BOXES.filter(box => 
          ['inpost_paczkomat', 'dhl_box', 'dpd_pickup'].includes(box.courier)
        );
        break;
      case 'international':
        filteredBoxes = BOXES.filter(box => 
          ['inpost_europa', 'dhl_europa', 'dpd_europa'].includes(box.courier)
        );
        break;
      default: // 'home'
        filteredBoxes = BOXES.filter(box => 
          ['inpost', 'dhl', 'dpd'].includes(box.courier)
        );
    }

    // Grupuj pudełka według kuriera
    const groupedBoxes = {};
    for (const box of filteredBoxes) {
      if (!groupedBoxes[box.courier]) {
        groupedBoxes[box.courier] = [];
      }
      groupedBoxes[box.courier].push(box);
    }

    const shippingOptions = [];

    // Oblicz dla każdego kuriera
    for (const [courier, courierBoxes] of Object.entries(groupedBoxes)) {
      // Sortuj pudełka od najtańszych
      courierBoxes.sort((a, b) => a.price - b.price);
      
      const bins = ffdPack(processedItems, courierBoxes);
      
      // Sprawdź czy wszystkie produkty się zmieściły
      const placedCount = bins.reduce((count, bin) => count + bin.items.length, 0);
      
      if (placedCount < processedItems.length) {
        continue; // Ten kurier nie może przewieźć wszystkich produktów
      }
      
      const totalCost = bins.reduce((sum, bin) => sum + bin.cost, 0);
      
      let label = `${courier.toUpperCase()} - ${totalCost.toFixed(2)} zł`;
      if (bins.length > 1) {
        label += ` (${bins.length} paczki)`;
      }
      
      shippingOptions.push({
        id: `kupmax_${courier}`,
        courier,
        label,
        cost: totalCost,
        packages: bins.length,
        boxes: bins.map(bin => ({
          name: bin.box.name,
          cost: bin.cost,
          items: bin.items.length
        }))
      });
    }

    // Sortuj według ceny
    shippingOptions.sort((a, b) => a.cost - b.cost);

    res.status(200).json({
      options: shippingOptions,
      itemsCount: processedItems.length
    });

  } catch (error) {
    console.error('Shipping calculation error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
}
