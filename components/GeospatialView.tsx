import React, { useState, useMemo } from 'react';
import { LGAData } from '../types';
import { SimpleSparkline } from './Charts';
import { Info, Thermometer, Droplets, Activity, Search, X, Filter, MapPin, ChevronRight } from 'lucide-react';

interface GeospatialViewProps {
  dataset: LGAData[];
  selectedDisease: string;
}

// Approximate relative layout of Katsina LGAs on a 10x10 hex grid
// q = column, r = row
const lgaHexCoords: Record<string, { q: number; r: number }> = {
  // North
  "Katsina": { q: 5, r: 1 },
  "Jibia": { q: 3, r: 1 },
  "Kaita": { q: 6, r: 0 },
  "Mashi": { q: 7, r: 1 },
  "Mani": { q: 8, r: 2 },
  
  // North-Central
  "Batagarawa": { q: 5, r: 2 },
  "Rimi": { q: 6, r: 2 },
  "Charanchi": { q: 6, r: 3 },
  "Kurfi": { q: 4, r: 3 },
  "Dutsin Ma": { q: 4, r: 4 },
  "Batsari": { q: 2, r: 3 },

  // East
  "Daura": { q: 8, r: 1 },
  "Zango": { q: 9, r: 1 },
  "Baure": { q: 9, r: 2 },
  "Sandamu": { q: 8, r: 0 },
  "Ingawa": { q: 7, r: 3 },
  "Kankia": { q: 7, r: 4 },
  "Kusada": { q: 6, r: 4 },
  "Bindawa": { q: 7, r: 2 },
  
  // Central/South
  "Safana": { q: 2, r: 4 },
  "Dan Musa": { q: 3, r: 5 },
  "Kankara": { q: 3, r: 6 },
  "Musawa": { q: 5, r: 5 },
  "Matazu": { q: 6, r: 5 },
  "Malumfashi": { q: 5, r: 6 },
  "Kafur": { q: 6, r: 7 },
  
  // South/West
  "Faskari": { q: 2, r: 7 },
  "Sabuwa": { q: 1, r: 8 },
  "Dandume": { q: 2, r: 8 },
  "Funtua": { q: 3, r: 8 },
  "Bakori": { q: 4, r: 7 },
  "Danja": { q: 5, r: 8 },
  
  // Misc
  "Dutsi": { q: 8, r: 3 },
};

const Hexagon = ({ q, r, size, color, label, onClick, isSelected, isDimmed }: any) => {
  // Flat-topped hexagon math
  const x = size * (3/2 * q);
  const y = size * (Math.sqrt(3)/2 * q + Math.sqrt(3) * r);
  
  const points = [
      [x + size * 0.5, y - size * Math.sqrt(3)/2],
      [x + size * 1.5, y - size * Math.sqrt(3)/2],
      [x + size * 2.0, y],
      [x + size * 1.5, y + size * Math.sqrt(3)/2],
      [x + size * 0.5, y + size * Math.sqrt(3)/2],
      [x - size * 0.5, y]
  ].map(p => p.join(',')).join(' ');

  return (
    <g 
      onClick={onClick} 
      className={`cursor-pointer transition-all duration-300 ${isDimmed ? 'opacity-20' : 'opacity-100 hover:opacity-80'}`}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      <polygon 
        points={points} 
        fill={color} 
        stroke={isSelected ? "#1e293b" : "white"} 
        strokeWidth={isSelected ? 3 : 1}
        className="transition-all duration-300 ease-in-out"
      />
      {isSelected && (
         <polygon 
            points={points} 
            fill="none" 
            stroke="white" 
            strokeWidth={1}
            strokeDasharray="4 2"
            className="animate-pulse"
         />
      )}
      <text 
        x={x + size * 0.75} 
        y={y + 5} 
        fontSize="8" 
        fill={parseInt(color.replace('#', ''), 16) > 0xffffff/1.5 ? 'black' : 'white'}
        textAnchor="middle" 
        className="pointer-events-none font-medium select-none"
        style={{ textShadow: '0px 1px 2px rgba(0,0,0,0.1)' }}
      >
        {label.substring(0, 6)}
      </text>
    </g>
  );
};

export const GeospatialView: React.FC<GeospatialViewProps> = ({ dataset, selectedDisease }) => {
  const [selectedMetric, setSelectedMetric] = useState<'risk' | 'cases' | 'rain'>('risk');
  const [activeLGA, setActiveLGA] = useState<LGAData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showHighRiskOnly, setShowHighRiskOnly] = useState(false);

  // Set default active LGA on load
  React.useEffect(() => {
    if (dataset.length > 0 && !activeLGA) {
      setActiveLGA(dataset[0]);
    }
  }, [dataset]);

  const getColor = (lga: LGAData) => {
    if (selectedMetric === 'risk') {
        const score = lga.risk_score;
        if (score > 75) return '#ef4444'; // Red
        if (score > 40) return '#eab308'; // Yellow
        return '#22c55e'; // Green
    }
    if (selectedMetric === 'cases') {
        const recentCases = lga.data.slice(-4).reduce((s, r) => s + r.cases, 0);
        if (recentCases > 50) return '#7c3aed'; // Violet
        if (recentCases > 10) return '#8b5cf6';
        return '#ddd6fe';
    }
    if (selectedMetric === 'rain') {
        const rain = lga.data[lga.data.length - 1].rainfall_mm;
        if (rain > 40) return '#1e40af'; // Dark Blue
        if (rain > 10) return '#3b82f6';
        return '#bfdbfe';
    }
    return '#94a3b8';
  };

  const filteredLGAs = useMemo(() => {
    return dataset.filter(lga => {
      const matchesSearch = lga.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRisk = showHighRiskOnly ? lga.risk_score > 70 : true;
      return matchesSearch && matchesRisk;
    });
  }, [dataset, searchTerm, showHighRiskOnly]);

  const activeData = activeLGA?.data || [];
  const sparklineCases = activeData.slice(-20).map(d => d.cases);
  const sparklineRain = activeData.slice(-20).map(d => d.rainfall_mm);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      {/* Map Area */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden relative">
        {/* Map Header / Controls */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col gap-4">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                    Katsina State Spatial Distribution
                </h3>
                {/* Metric Toggles */}
                <div className="flex bg-white rounded-lg border border-slate-200 p-1 shadow-sm">
                    <button 
                        onClick={() => setSelectedMetric('risk')}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedMetric === 'risk' ? 'bg-red-100 text-red-700' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        Risk Score
                    </button>
                    <button 
                        onClick={() => setSelectedMetric('cases')}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedMetric === 'cases' ? 'bg-purple-100 text-purple-700' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        Cases
                    </button>
                    <button 
                        onClick={() => setSelectedMetric('rain')}
                        className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedMetric === 'rain' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        Rainfall
                    </button>
                </div>
            </div>

            {/* Search and Filters Bar */}
            <div className="flex gap-3 items-center z-20">
                <div className="relative flex-1 max-w-md group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500" size={16} />
                    <input 
                        type="text" 
                        placeholder="Search LGA to locate..." 
                        className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                    
                    {/* Autocomplete Dropdown */}
                    {searchTerm && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg border border-slate-200 shadow-xl max-h-60 overflow-y-auto custom-scrollbar z-50 animate-in fade-in zoom-in-95 duration-200">
                             {filteredLGAs.length > 0 ? (
                                 filteredLGAs.map(lga => (
                                     <button
                                        key={lga.id}
                                        onClick={() => {
                                            setActiveLGA(lga);
                                            setSearchTerm(''); // Optional: clear search on select to see full map again
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex justify-between items-center"
                                     >
                                        <span>{lga.name}</span>
                                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${lga.risk_score > 70 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                            Risk: {lga.risk_score.toFixed(0)}
                                        </span>
                                     </button>
                                 ))
                             ) : (
                                 <div className="p-4 text-center text-slate-400 text-sm">No LGA found matching "{searchTerm}"</div>
                             )}
                        </div>
                    )}
                </div>

                <button 
                    onClick={() => setShowHighRiskOnly(!showHighRiskOnly)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${showHighRiskOnly ? 'bg-red-50 border-red-200 text-red-700' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                >
                    <Filter size={14} />
                    High Risk Only
                </button>
            </div>
        </div>
        
        {/* Map Visualization */}
        <div className="flex-1 bg-slate-100 relative overflow-hidden flex items-center justify-center p-8">
           <svg viewBox="0 0 600 500" className="w-full h-full max-w-2xl drop-shadow-xl transition-all duration-500">
             {dataset.map((lga) => {
               const coords = lgaHexCoords[lga.name];
               if (!coords) return null;
               
               // Check if dimmed by filter
               const isDimmed = (showHighRiskOnly && lga.risk_score <= 70) || (searchTerm && !lga.name.toLowerCase().includes(searchTerm.toLowerCase()));

               return (
                 <Hexagon 
                    key={lga.id}
                    q={coords.q}
                    r={coords.r}
                    size={35}
                    color={getColor(lga)}
                    label={lga.name}
                    isSelected={activeLGA?.id === lga.id}
                    isDimmed={isDimmed}
                    onClick={() => setActiveLGA(lga)}
                 />
               );
             })}
           </svg>
           
           {/* Floating Legend */}
           <div className="absolute bottom-4 right-4 bg-white/95 p-3 rounded-lg text-xs backdrop-blur-md border border-slate-200 shadow-sm z-10">
             <h5 className="font-bold mb-2 text-slate-700">Legend ({selectedMetric})</h5>
             {selectedMetric === 'risk' && (
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded-sm"></div> High Risk (>75)</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-500 rounded-sm"></div> Medium (40-75)</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-500 rounded-sm"></div> Low (&lt;40)</div>
                </div>
             )}
             {selectedMetric === 'cases' && (
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-violet-600 rounded-sm"></div> High Activity</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-violet-400 rounded-sm"></div> Moderate</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-violet-200 rounded-sm"></div> Low/Zero</div>
                </div>
             )}
             {selectedMetric === 'rain' && (
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-700 rounded-sm"></div> Heavy Rain</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-200 rounded-sm"></div> Dry</div>
                </div>
             )}
           </div>
        </div>
      </div>

      {/* Side Panel - Detailed Profile */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full transition-all duration-300">
         <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
            <div>
                <h3 className="font-bold text-lg text-slate-800">{activeLGA ? activeLGA.name : 'Select LGA'}</h3>
                <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">LGA Surveillance Profile</p>
            </div>
            {activeLGA && (
                <div className={`px-2 py-1 rounded text-xs font-bold ${activeLGA.risk_score > 70 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    Risk: {activeLGA.risk_score.toFixed(0)}
                </div>
            )}
         </div>
         
         {activeLGA ? (
             <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1">
                {/* Risk Gauge */}
                <div className="text-center relative">
                    <div className="relative inline-flex items-center justify-center">
                        <svg className="w-32 h-32 transform -rotate-90">
                            <circle className="text-slate-100" strokeWidth="10" stroke="currentColor" fill="transparent" r="50" cx="64" cy="64" />
                            <circle 
                                className={`${activeLGA.risk_score > 70 ? 'text-red-500' : activeLGA.risk_score > 40 ? 'text-yellow-500' : 'text-green-500'} transition-all duration-1000 ease-out`} 
                                strokeWidth="10" 
                                strokeDasharray={314} 
                                strokeDashoffset={314 - (314 * activeLGA.risk_score) / 100} 
                                strokeLinecap="round" 
                                stroke="currentColor" 
                                fill="transparent" 
                                r="50" 
                                cx="64" 
                                cy="64" 
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                             <span className="text-3xl font-bold text-slate-700">{activeLGA.risk_score.toFixed(0)}</span>
                             <span className="text-[10px] text-slate-400 font-medium uppercase">Score</span>
                        </div>
                    </div>
                    
                    <div className="mt-4 grid grid-cols-2 gap-2 text-left">
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><MapPin size={10}/> Coordinates</p>
                            <p className="font-mono text-xs text-slate-700">12.99°N, 7.60°E</p>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <p className="text-xs text-slate-500 mb-1">Alert Level</p>
                            <p className={`font-bold text-xs ${activeLGA.risk_score > 70 ? 'text-red-600' : 'text-green-600'}`}>
                                {activeLGA.risk_score > 70 ? 'CRITICAL' : 'MONITOR'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Charts */}
                <div className="space-y-6">
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-slate-600 flex items-center gap-2">
                                <Activity size={14} className="text-violet-500" /> Case Trend (20 wks)
                            </span>
                            <span className="text-sm font-bold text-slate-800">{activeData[activeData.length-1].cases} cases</span>
                        </div>
                        <div className="h-16 bg-violet-50 rounded-lg p-2 border border-violet-100">
                           <SimpleSparkline data={sparklineCases} color="#8b5cf6" />
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-slate-600 flex items-center gap-2">
                                <Droplets size={14} className="text-blue-500" /> Rainfall (20 wks)
                            </span>
                            <span className="text-sm font-bold text-slate-800">{activeData[activeData.length-1].rainfall_mm} mm</span>
                        </div>
                         <div className="h-16 bg-blue-50 rounded-lg p-2 border border-blue-100">
                            <SimpleSparkline data={sparklineRain} color="#3b82f6" />
                        </div>
                    </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Demographics</h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-xs text-slate-500">Population</p>
                            <p className="font-semibold text-slate-800">{activeLGA.population.toLocaleString()}</p>
                        </div>
                         <div>
                            <p className="text-xs text-slate-500">Poverty Index</p>
                            <p className="font-semibold text-slate-800">{activeLGA.poverty_index}</p>
                        </div>
                         <div className="col-span-2 pt-2 border-t border-slate-200 mt-2">
                            <p className="text-xs text-slate-500 flex justify-between">
                                Access to Healthcare 
                                <span className="font-semibold text-green-600">Moderate</span>
                            </p>
                            <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1">
                                <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '65%' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <button className="w-full py-2.5 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 group">
                    View Full Report
                    <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                </button>
             </div>
         ) : (
            <div className="p-8 text-center text-slate-400 flex flex-col items-center justify-center h-full">
                <div className="bg-slate-50 p-4 rounded-full mb-4">
                    <Info size={32} className="opacity-40" />
                </div>
                <p className="text-slate-600 font-medium">No LGA Selected</p>
                <p className="text-sm mt-2 max-w-[200px]">Click on the map or use the search bar to view a detailed epidemiological profile.</p>
            </div>
         )}
      </div>
    </div>
  );
};