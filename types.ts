export enum DiseaseType {
  CHOLERA = 'Cholera',
  MEASLES = 'Measles',
  LASSA_FEVER = 'Lassa Fever',
  MALARIA = 'Malaria',
  CSM = 'Cerebrospinal Meningitis'
}

export enum ModelType {
  RANDOM_FOREST = 'Random Forest',
  XGBOOST = 'XGBoost',
  LSTM = 'LSTM (Deep Learning)',
  ARIMA_HYBRID = 'Hybrid ARIMA-LSTM'
}

export interface WeeklyRecord {
  week: number; // ISO Week 1-52
  year: number;
  date: string;
  cases: number;
  rainfall_mm: number;
  avg_temp_c: number;
  humidity_pct: number;
  mobility_index: number; // New: Population mobility proxy (0-100)
  outbreak_flag: boolean; // Derived target variable
  // Forecast specific fields
  isForecast?: boolean;
  ci_lower?: number;
  ci_upper?: number;
}

export interface LGAData {
  id: string;
  name: string;
  population: number;
  poverty_index: number;
  data: WeeklyRecord[];
  risk_score: number; // 0-100 current risk
}

export interface PredictionResult {
  model: ModelType;
  predicted_cases: number[];
  confidence_interval: [number, number][];
  metrics: {
    rmse: number;
    mae: number;
    auc: number;
  };
}

export interface ChartDataPoint {
  name: string;
  [key: string]: number | string;
}