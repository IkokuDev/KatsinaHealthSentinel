import { KATSINA_LGAS } from '../constants';

const startDate = new Date('2018-01-01');
const totalWeeks = 365; // ~7 years

export interface WeeklyDataPoint {
  weekStr: string; // ISO string "2024-W40"
  weekNum: number;
  year: number;
  date: string;
  lga: string;
  cholera: number;
  csm: number;
  lassa: number;
  measles: number;
  malaria: number;
  rainfall_mm: number;
  temp_c: number;
  humidity: number;
  mobility_index: number; // New field
  population: number;
  outbreak_flag: boolean;
}

// Helper to add weeks
const addWeeks = (date: Date, weeks: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + weeks * 7);
  return result;
};

// Helper to get ISO week number (approximate for simplicity)
const getWeekNumber = (d: Date): number => {
    const onejan = new Date(d.getFullYear(), 0, 1);
    const millisecsInDay = 86400000;
    return Math.ceil((((d.getTime() - onejan.getTime()) / millisecsInDay) + onejan.getDay() + 1) / 7);
};

export const generateRealisticDataset = (): WeeklyDataPoint[] => {
  const data: WeeklyDataPoint[] = [];

  for (let w = 0; w < totalWeeks; w++) {
    const currentDate = addWeeks(startDate, w);
    const year = currentDate.getFullYear();
    const weekNum = getWeekNumber(currentDate);
    // Format YYYY-WXX
    const weekStr = `${year}-W${String(weekNum).padStart(2, '0')}`;
    const dateStr = currentDate.toISOString().split('T')[0];
    
    const month = currentDate.getMonth() + 1;
    // Northern Nigeria seasons:
    // Rainy: May/June to September/October
    // Dry/Hot: March to May
    // Harmattan (Dry/Cool): November to February
    
    const isRainySeason = month >= 6 && month <= 9;
    const isDryHotSeason = month >= 3 && month <= 5;
    const isHarmattan = month >= 11 || month <= 2;

    KATSINA_LGAS.forEach((lga) => {
      // --- Environmental Factors (Realistic for Katsina) ---
      // Rainfall peaks in July/August (up to 200mm/month -> ~50mm/week)
      let rainfall = 0;
      if (isRainySeason) {
        // Peak around August (month 8)
        const peakDist = Math.abs(month - 8);
        rainfall = Math.max(0, (60 - peakDist * 15) + (Math.random() * 40 - 20));
      } else {
        rainfall = Math.random() * 2; // Very little rain otherwise
      }
      
      // Temperature: Peaks in April/May (40C+), lowest in Dec/Jan
      let tempBase = 30;
      if (isDryHotSeason) tempBase = 38;
      if (isRainySeason) tempBase = 28; // Cooled by rain
      if (isHarmattan) tempBase = 24;
      const temp = tempBase + (Math.random() * 4 - 2);

      // Humidity: High in rainy season, very low in dry/harmattan
      let humidityBase = 20;
      if (isRainySeason) humidityBase = 75;
      if (isHarmattan) humidityBase = 15;
      const humidity = Math.min(100, Math.max(5, humidityBase + (Math.random() * 10 - 5)));

      // --- Mobility Index (New for Thesis) ---
      // Simulates market attendance and inter-LGA travel.
      // Higher during dry season (easier travel), drops slightly in heavy rain.
      // Random spikes for festival periods (Sallah, etc.)
      let mobilityBase = 60;
      if (isDryHotSeason) mobilityBase = 80;
      if (isRainySeason) mobilityBase = 50; 
      
      // Add random "market day" noise
      const mobility = Math.min(100, Math.max(10, mobilityBase + (Math.random() * 30 - 15)));

      // --- Disease Patterns ---
      
      // Malaria: Heavily correlated with rainfall (lagged)
      // Base levels + spike during rainy season
      let malaria = isRainySeason ? 150 + Math.random() * 100 : 20 + Math.random() * 30;
      // Slight bump just after rainy season
      if (month === 10) malaria = 100 + Math.random() * 50;

      // Cholera: Rainy season outbreaks + poor sanitation
      let cholera = isRainySeason ? 5 + Math.random() * 10 : 0 + Math.random() * 2;
      
      // CSM (Meningitis): Dry/Hot season (peak March/April)
      let csm = isDryHotSeason ? 10 + Math.random() * 20 : 0 + Math.random() * 2;
      
      // Lassa: Dry season (rat breeding/burning bushes)
      let lassa = isHarmattan ? 2 + Math.random() * 5 : 0 + Math.random() * 1;
      
      // Measles: Hot season mostly
      let measles = (isDryHotSeason || isHarmattan) ? 15 + Math.random() * 25 : 2 + Math.random() * 5;


      // --- HISTORICAL OUTBREAK INJECTION ---
      // 1. Cholera 2021 Major Outbreak (Weeks ~25-40)
      if (year === 2021 && weekNum >= 25 && weekNum <= 40) {
        cholera *= (6 + Math.random() * 4);
      }
      // 2. Cholera 2023 Outbreak (Weeks ~28-35)
      if (year === 2023 && weekNum >= 28 && weekNum <= 35) {
        cholera *= (8 + Math.random() * 5);
      }
      // 3. CSM 2024 Outbreak (Weeks ~10-18)
      if (year === 2024 && weekNum >= 10 && weekNum <= 18) {
        csm *= (10 + Math.random() * 5);
      }
      // 4. Measles 2019 Outbreak (Weeks ~8-16)
      if (year === 2019 && weekNum >= 8 && weekNum <= 16) {
        measles *= (15 + Math.random() * 5);
      }
       // 5. Measles 2022 Resurgence
      if (year === 2022 && weekNum >= 5 && weekNum <= 15) {
        measles *= (12 + Math.random() * 4);
      }

      // Determine outbreak flag
      // Thresholds are arbitrary for demo but based on "alert thresholds"
      const isOutbreak = 
        (cholera > 50) || 
        (csm > 40) || 
        (measles > 60) || 
        (lassa > 10);

      data.push({
        weekStr,
        weekNum,
        year,
        date: dateStr,
        lga,
        cholera: Math.floor(cholera),
        csm: Math.floor(csm),
        lassa: parseFloat(lassa.toFixed(1)),
        measles: Math.floor(measles),
        malaria: Math.floor(malaria),
        rainfall_mm: parseFloat(rainfall.toFixed(1)),
        temp_c: parseFloat(temp.toFixed(1)),
        humidity: Math.floor(humidity),
        mobility_index: Math.floor(mobility),
        population: Math.floor(150000 + Math.random() * 300000), // Varies slightly per row in this simple generator, practically static per LGA usually
        outbreak_flag: isOutbreak,
      });
    });
  }

  return data;
};

// Generate once
export const KATSINA_REALISTIC_DATA = generateRealisticDataset();