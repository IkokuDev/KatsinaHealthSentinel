import { LGAData, WeeklyRecord, DiseaseType, ModelType } from '../types';
import { KATSINA_REALISTIC_DATA, WeeklyDataPoint } from './realisticSyntheticData';
import { KATSINA_LGAS } from '../constants';

export const generateMockData = (disease: DiseaseType): LGAData[] => {
  // 1. Group flat data by LGA
  const groupedData: Record<string, WeeklyDataPoint[]> = {};
  
  KATSINA_REALISTIC_DATA.forEach(record => {
    if (!groupedData[record.lga]) {
      groupedData[record.lga] = [];
    }
    groupedData[record.lga].push(record);
  });

  // 2. Transform into LGAData format
  return KATSINA_LGAS.map((lgaName, index) => {
    const lgaRecords = groupedData[lgaName] || [];
    
    // Sort by date just in case
    lgaRecords.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Map to WeeklyRecord based on selected disease
    const weeklyRecords: WeeklyRecord[] = lgaRecords.map(r => {
      let cases = 0;
      switch (disease) {
        case DiseaseType.CHOLERA: cases = r.cholera; break;
        case DiseaseType.CSM: cases = r.csm; break;
        case DiseaseType.LASSA_FEVER: cases = r.lassa; break;
        case DiseaseType.MEASLES: cases = r.measles; break;
        case DiseaseType.MALARIA: cases = r.malaria; break;
        default: cases = 0;
      }

      // Recalculate outbreak flag specific to this disease selection
      const outbreak_threshold = disease === DiseaseType.MALARIA ? 300 : 20; 
      const isOutbreak = cases > outbreak_threshold;

      return {
        week: r.weekNum,
        year: r.year,
        date: r.date,
        cases: cases,
        rainfall_mm: r.rainfall_mm,
        avg_temp_c: r.temp_c,
        humidity_pct: r.humidity,
        mobility_index: r.mobility_index, // Mapped here
        outbreak_flag: isOutbreak
      };
    });

    // Calculate generic stats
    const population = lgaRecords[0]?.population || 200000;
    const poverty_index = 0.6; // Placeholder constant or could be randomized per LGA
    
    // Risk Score: Based on last 4 weeks of cases
    const recent = weeklyRecords.slice(-4);
    const recentAvg = recent.reduce((sum, r) => sum + r.cases, 0) / (recent.length || 1);
    // Normalize risk 0-100 roughly
    const risk_score = Math.min(100, (recentAvg / 10) * 10); 

    return {
      id: `lga-${index}`,
      name: lgaName,
      population,
      poverty_index,
      data: weeklyRecords,
      risk_score
    };
  });
};

// New function to simulate future forecasting
export const generateForecast = (
  historicalData: WeeklyRecord[], 
  model: ModelType
): WeeklyRecord[] => {
  const lastRecord = historicalData[historicalData.length - 1];
  const lastDate = new Date(lastRecord.date);
  const forecast: WeeklyRecord[] = [];
  
  // Calculate simple trend from last 4 weeks
  const last4 = historicalData.slice(-4);
  const avgCases = last4.reduce((sum, r) => sum + r.cases, 0) / 4;
  const trend = (lastRecord.cases - last4[0].cases) / 4; // slope

  for (let i = 1; i <= 4; i++) {
    const nextDate = new Date(lastDate);
    nextDate.setDate(nextDate.getDate() + (i * 7));
    
    // Calculate week/year (simplified)
    const nextWeek = lastRecord.week + i; 
    // Handle year rollover if needed, keeping simple for demo
    
    let predictedCases = 0;
    let variance = 0;

    // Simulate Model Characteristics
    switch (model) {
        case ModelType.ARIMA_HYBRID:
            // Smooth, trend following, low variance
            predictedCases = lastRecord.cases + (trend * i) + (Math.sin(i) * 2);
            variance = 5;
            break;
        case ModelType.XGBOOST:
            // Can handle non-linear jumps
            predictedCases = lastRecord.cases + (trend * i * 1.2) + (Math.random() * 10 - 5);
            variance = 12;
            break;
        case ModelType.LSTM:
            // Smoothest
            predictedCases = (lastRecord.cases * 0.4) + (avgCases * 0.6) + (Math.cos(i) * 5);
            variance = 8;
            break;
        case ModelType.RANDOM_FOREST:
            // Step-like, conservative
            predictedCases = avgCases + (Math.random() * 4 - 2);
            variance = 15;
            break;
    }

    predictedCases = Math.max(0, predictedCases); // No negative cases

    forecast.push({
        week: nextWeek,
        year: lastRecord.year, // Assuming no rollover for short 4-week forecast
        date: nextDate.toISOString().split('T')[0],
        cases: predictedCases,
        rainfall_mm: 0, // Not predicting weather for now
        avg_temp_c: 0,
        humidity_pct: 0,
        mobility_index: 0, // Placeholder
        outbreak_flag: predictedCases > 20, // Threshold
        isForecast: true,
        ci_lower: Math.max(0, predictedCases - variance),
        ci_upper: predictedCases + variance
    });
  }

  return forecast;
}