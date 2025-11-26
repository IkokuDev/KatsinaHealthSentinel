import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { EpidemicCurve, ModelComparisonChart, PredictionChart } from './components/Charts';
import { ModelResults } from './components/ModelResults';
import { GeospatialView } from './components/GeospatialView';
import { ReportsView } from './components/ReportsView';
import { generateMockData, generateForecast } from './services/mockData';
import { getOutbreakAnalysis } from './services/geminiService';
import { DiseaseType, LGAData, ModelType, WeeklyRecord } from './types';
import { 
  AlertTriangle, 
  Droplets, 
  Thermometer, 
  Users, 
  Search, 
  Filter, 
  Download,
  Bot,
  ArrowUpRight,
  RefreshCcw,
  MapPin,
  FileText,
  Play,
  Activity
} from 'lucide-react';

const StatCard = ({ label, value, trend, icon: Icon, colorClass }: any) => (
  <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-start justify-between">
    <div>
      <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
      {trend && (
        <p className={`text-xs font-medium mt-2 flex items-center ${trend > 0 ? 'text-red-500' : 'text-green-500'}`}>
          <ArrowUpRight size={12} className="mr-1" />
          {trend > 0 ? '+' : ''}{trend}% vs last month
        </p>
      )}
    </div>
    <div className={`p-3 rounded-lg ${colorClass}`}>
      <Icon size={20} className="text-white" />
    </div>
  </div>
);

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseType>(DiseaseType.CHOLERA);
  const [dataset, setDataset] = useState<LGAData[]>([]);
  const [selectedLGA, setSelectedLGA] = useState<LGAData | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Model State
  const [selectedModel, setSelectedModel] = useState<ModelType>(ModelType.ARIMA_HYBRID);
  const [forecastData, setForecastData] = useState<WeeklyRecord[]>([]);
  const [isRunningModel, setIsRunningModel] = useState(false);

  // Initial Data Load
  useEffect(() => {
    const data = generateMockData(selectedDisease);
    setDataset(data);
    // Persist selected LGA if possible, else default to first
    if (selectedLGA) {
      const updatedLGA = data.find(d => d.id === selectedLGA.id);
      setSelectedLGA(updatedLGA || data[0]);
    } else {
      setSelectedLGA(data[0]); 
    }
    setAiAnalysis(null);
    setForecastData([]); // Reset forecast on data change
  }, [selectedDisease]);

  const filteredDataset = useMemo(() => {
    return dataset.filter(lga => lga.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [dataset, searchTerm]);

  const handleGeminiAnalysis = async () => {
    if (!selectedLGA) return;
    setIsAnalyzing(true);
    const result = await getOutbreakAnalysis(selectedLGA.name, selectedDisease, selectedLGA.data);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const handleRunForecast = () => {
    if (!selectedLGA) return;
    setIsRunningModel(true);
    // Simulate API delay
    setTimeout(() => {
        const forecast = generateForecast(selectedLGA.data, selectedModel);
        setForecastData(forecast);
        setIsRunningModel(false);
    }, 800);
  };

  const handleExportCSV = () => {
    if (!dataset.length) return;
    
    // Flatten data
    const csvRows = [];
    // Header
    csvRows.push(['LGA', 'Week', 'Year', 'Date', 'Cases', 'Rainfall(mm)', 'Temp(C)', 'Humidity', 'MobilityIndex', 'OutbreakFlag']);
    
    dataset.forEach(lga => {
        lga.data.forEach(r => {
            csvRows.push([
                lga.name,
                r.week,
                r.year,
                r.date,
                r.cases,
                r.rainfall_mm,
                r.avg_temp_c,
                r.humidity_pct,
                r.mobility_index,
                r.outbreak_flag ? 1 : 0
            ].join(','));
        });
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `katsina_surveillance_data_${selectedDisease}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalCases = useMemo(() => {
    // Sum cases for the most recent year (2024 in the dataset)
    return dataset.reduce((acc, lga) => {
        const last52 = lga.data.slice(-52);
        return acc + last52.reduce((sum, r) => sum + r.cases, 0);
    }, 0);
  }, [dataset]);

  const highRiskLGAs = useMemo(() => dataset.filter(d => d.risk_score > 70).length, [dataset]);
  
  // Calculate average mobility for dashboard
  const avgMobility = useMemo(() => {
      if (!dataset.length) return 0;
      let sum = 0;
      let count = 0;
      dataset.forEach(lga => {
          // Look at last 4 weeks only
          const recent = lga.data.slice(-4);
          recent.forEach(r => {
              sum += r.mobility_index;
              count++;
          });
      });
      return count ? (sum / count).toFixed(1) : 0;
  }, [dataset]);

  // --- Views ---

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Cases (Last 52 Wks)" value={totalCases.toLocaleString()} trend={12} icon={Users} colorClass="bg-blue-500" />
        <StatCard label="High Risk LGAs" value={highRiskLGAs} trend={5} icon={AlertTriangle} colorClass="bg-red-500" />
        <StatCard label="Avg Rainfall (mm)" value="45.2" trend={-10} icon={Droplets} colorClass="bg-cyan-500" />
        <StatCard label="Mobility Index" value={avgMobility} trend={8} icon={Activity} colorClass="bg-violet-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
           {selectedLGA && (
             <EpidemicCurve data={selectedLGA.data} showEnvironment={true} />
           )}
           
           <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
             <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Bot size={18} className="text-purple-600" />
                  AI Epidemiologist Insight
                </h3>
                <button 
                  onClick={handleGeminiAnalysis}
                  disabled={isAnalyzing}
                  className="text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full font-medium hover:bg-purple-200 transition-colors disabled:opacity-50"
                >
                  {isAnalyzing ? 'Analyzing...' : 'Analyze Now'}
                </button>
             </div>
             <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-700 leading-relaxed border border-slate-100">
               {aiAnalysis ? (
                 <p>{aiAnalysis}</p>
               ) : (
                 <p className="text-slate-400 italic">Select an LGA and click 'Analyze Now' to get Gemini-powered insights on recent transmission dynamics.</p>
               )}
             </div>
           </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-full flex flex-col">
            <h3 className="font-semibold text-slate-800 mb-4">LGA Risk Watchlist</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3 max-h-[500px]">
              {dataset.sort((a,b) => b.risk_score - a.risk_score).map(lga => (
                <div 
                  key={lga.id} 
                  onClick={() => { setSelectedLGA(lga); setAiAnalysis(null); setForecastData([]); }}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedLGA?.id === lga.id ? 'border-blue-500 bg-blue-50' : 'border-slate-100 hover:border-blue-300'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-slate-800">{lga.name}</h4>
                      <p className="text-xs text-slate-500">Pop: {lga.population.toLocaleString()}</p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded ${lga.risk_score > 70 ? 'bg-red-100 text-red-700' : lga.risk_score > 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                      Risk: {lga.risk_score.toFixed(0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderModels = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="lg:col-span-1 space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4">Run Prediction</h3>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="text-xs font-medium text-slate-500 block mb-1">Target LGA</label>
                          <select 
                            className="w-full p-2 border border-slate-300 rounded-md text-sm bg-slate-50 text-slate-700"
                            value={selectedLGA?.id ?? ''}
                            onChange={(e) => {
                                const lga = dataset.find(d => d.id === e.target.value);
                                if (lga) { setSelectedLGA(lga); setForecastData([]); }
                            }}
                          >
                              {dataset.map(lga => (
                                  <option key={lga.id} value={lga.id}>{lga.name}</option>
                              ))}
                          </select>
                      </div>

                      <div>
                          <label className="text-xs font-medium text-slate-500 block mb-1">Model Architecture</label>
                          <select 
                             className="w-full p-2 border border-slate-300 rounded-md text-sm bg-slate-50 text-slate-700"
                             value={selectedModel}
                             onChange={(e) => {
                                 setSelectedModel(e.target.value as ModelType);
                                 setForecastData([]); // Clear old forecast
                             }}
                          >
                              {Object.values(ModelType).map(m => (
                                  <option key={m} value={m}>{m}</option>
                              ))}
                          </select>
                      </div>

                      <button 
                        onClick={handleRunForecast}
                        disabled={isRunningModel || !selectedLGA}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all"
                      >
                          {isRunningModel ? <RefreshCcw size={16} className="animate-spin" /> : <Play size={16} />}
                          {isRunningModel ? 'Running Model...' : 'Run Forecast'}
                      </button>
                  </div>
                  
                  <div className="mt-6 pt-6 border-t border-slate-100">
                      <p className="text-xs text-slate-400 mb-2">Algorithm Status</p>
                      <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 p-2 rounded">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          Pipelines Active (v1.0.4)
                      </div>
                  </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-sm text-blue-900">
                  <h4 className="font-semibold mb-2">Model Note</h4>
                  {selectedModel === ModelType.ARIMA_HYBRID && "ARIMA-LSTM combines linear trend analysis with Deep Learning for seasonality. Best for stable, seasonal diseases like Malaria."}
                  {selectedModel === ModelType.XGBOOST && "XGBoost uses decision trees with gradient boosting. Excellent at detecting sudden outbreaks based on environmental thresholds."}
                  {selectedModel === ModelType.RANDOM_FOREST && "Random Forest averages multiple decision trees. Very stable but might under-predict extreme outlier events."}
                  {selectedModel === ModelType.LSTM && "Long Short-Term Memory networks excel at learning long-term dependencies in time-series data."}
              </div>
          </div>

          {/* Visualization */}
          <div className="lg:col-span-2 space-y-6">
              {forecastData.length > 0 && selectedLGA ? (
                  <PredictionChart 
                    historical={selectedLGA.data} 
                    forecast={forecastData} 
                    modelName={selectedModel} 
                  />
              ) : (
                  <div className="h-[400px] bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center text-slate-400">
                      <Bot size={48} className="mb-4 opacity-20" />
                      <p>Select an LGA and Model to generate a forecast.</p>
                  </div>
              )}

              <ModelComparisonChart data={[
                { name: 'Random Forest', auc: 0.88, rmse: 0.35 },
                { name: 'XGBoost', auc: 0.92, rmse: 0.28 },
                { name: 'LSTM (Deep)', auc: 0.89, rmse: 0.31 },
                { name: 'Hybrid ARIMA', auc: 0.94, rmse: 0.25 },
            ]} />
          </div>
      </div>
    </div>
  );

  const renderSurveillance = () => (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-140px)]">
      <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
        <h3 className="font-semibold text-slate-700">Raw Surveillance Data</h3>
        <div className="flex gap-2">
            <button className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium text-slate-600 hover:bg-slate-50">
                <Filter size={14} /> Filter
            </button>
            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
                <Download size={14} /> Export CSV
            </button>
        </div>
      </div>
      <div className="overflow-auto flex-1 custom-scrollbar">
        <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-500 font-medium sticky top-0 z-10">
                <tr>
                    <th className="px-4 py-3">LGA</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Week</th>
                    <th className="px-4 py-3">Cases</th>
                    <th className="px-4 py-3">Rain (mm)</th>
                    <th className="px-4 py-3">Temp (°C)</th>
                    <th className="px-4 py-3">Mobility Idx</th>
                    <th className="px-4 py-3">Status</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {filteredDataset.flatMap(lga => 
                    // Showing last 20 records per LGA for better performance in demo list
                    lga.data.slice(-20).reverse().map((record, idx) => ( 
                        <tr key={`${lga.id}-${idx}`} className="hover:bg-slate-50">
                            <td className="px-4 py-2 font-medium text-slate-700">{lga.name}</td>
                            <td className="px-4 py-2 text-slate-500">{record.date}</td>
                            <td className="px-4 py-2 text-slate-500">{record.week}/{record.year}</td>
                            <td className="px-4 py-2 font-mono text-slate-700">{record.cases}</td>
                            <td className="px-4 py-2 text-slate-500">{record.rainfall_mm}</td>
                            <td className="px-4 py-2 text-slate-500">{record.avg_temp_c}</td>
                            <td className="px-4 py-2 text-slate-500">
                                <span className={`px-1.5 py-0.5 rounded text-xs ${record.mobility_index > 80 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100'}`}>
                                    {record.mobility_index}
                                </span>
                            </td>
                            <td className="px-4 py-2">
                                {record.outbreak_flag ? (
                                    <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">OUTBREAK</span>
                                ) : (
                                    <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs">Normal</span>
                                )}
                            </td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar currentView={currentView} setView={setCurrentView} />
      
      <main className="flex-1 p-8 overflow-y-auto max-h-screen custom-scrollbar">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {currentView === 'dashboard' && 'Dashboard Overview'}
              {currentView === 'surveillance' && 'Surveillance Data Manager'}
              {currentView === 'geo' && 'Geospatial Analysis'}
              {currentView === 'models' && 'Predictive Models'}
              {currentView === 'results' && 'Model Performance Results'}
              {currentView === 'report' && 'Generated Reports'}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Surveillance Week 48, 2024 | Data Source: Katsina State MoH
            </p>
          </div>
          
          <div className="flex items-center gap-4">
             {currentView !== 'results' && currentView !== 'report' && (
                <>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                    type="text" 
                    placeholder="Search LGA..." 
                    className="pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <select 
                    className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                    value={selectedDisease}
                    onChange={(e) => setSelectedDisease(e.target.value as DiseaseType)}
                >
                    {Object.values(DiseaseType).map((d) => (
                        <option key={d} value={d}>{d}</option>
                    ))}
                </select>
                </>
             )}
          </div>
        </header>

        {currentView === 'dashboard' && renderDashboard()}
        {currentView === 'models' && renderModels()}
        {currentView === 'results' && <ModelResults />}
        {currentView === 'surveillance' && renderSurveillance()}
        {currentView === 'geo' && (
            <GeospatialView dataset={dataset} selectedDisease={selectedDisease} />
        )}
         {currentView === 'report' && (
            <ReportsView dataset={dataset} />
        )}
      </main>
    </div>
  );
};

export default App;