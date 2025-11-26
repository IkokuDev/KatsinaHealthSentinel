import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, ComposedChart, Area
} from 'recharts';
import { WeeklyRecord } from '../types';
import { COLORS } from '../constants';

interface EpidemicCurveProps {
  data: WeeklyRecord[];
  showEnvironment?: boolean;
}

export const EpidemicCurve: React.FC<EpidemicCurveProps> = ({ data, showEnvironment = false }) => {
  // Take last 52 weeks for readability
  const displayData = data.slice(-52);

  return (
    <div className="h-[350px] w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Epidemic Curve (Last 52 Weeks)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={displayData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="date" 
            tickFormatter={(val) => {
                const d = new Date(val);
                return `${d.getMonth()+1}/${d.getDate()}`;
            }}
            tick={{fontSize: 12, fill: '#64748b'}} 
          />
          <YAxis yAxisId="left" label={{ value: 'Cases', angle: -90, position: 'insideLeft' }} tick={{fontSize: 12}} />
          {showEnvironment && (
             <YAxis yAxisId="right" orientation="right" label={{ value: 'Rain (mm)', angle: 90, position: 'insideRight' }} tick={{fontSize: 12}} />
          )}
          
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            labelFormatter={(label) => new Date(label).toLocaleDateString()}
          />
          <Legend wrapperStyle={{ paddingTop: '10px' }} />

          {showEnvironment && (
            <Area yAxisId="right" type="monotone" dataKey="rainfall_mm" fill={COLORS.primary} fillOpacity={0.2} stroke={COLORS.primary} name="Rainfall (mm)" />
          )}
          <Bar yAxisId="left" dataKey="cases" barSize={20} fill={COLORS.danger} name="Confirmed Cases" radius={[4, 4, 0, 0]} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

interface PredictionChartProps {
    historical: WeeklyRecord[];
    forecast: WeeklyRecord[];
    modelName: string;
}

export const PredictionChart: React.FC<PredictionChartProps> = ({ historical, forecast, modelName }) => {
    // Combine last 20 historical points with forecast for context
    const contextData = historical.slice(-20);
    const combinedData = [...contextData, ...forecast];

    return (
        <div className="h-[400px] w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-slate-700">
                    Forecast Visualization: <span className="text-blue-600">{modelName}</span>
                </h3>
                <div className="flex gap-4 text-xs">
                    <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-slate-400 rounded-full"></div> Historical
                    </div>
                    <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div> Predicted
                    </div>
                </div>
            </div>
            
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={combinedData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => {
                            const d = new Date(val);
                            return `${d.getMonth()+1}/${d.getDate()}`;
                        }}
                        tick={{fontSize: 12}} 
                    />
                    <YAxis label={{ value: 'Cases', angle: -90, position: 'insideLeft' }} />
                    <Tooltip 
                        content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                                const data = payload[0].payload;
                                return (
                                    <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg">
                                        <p className="font-bold text-slate-700">{new Date(label).toLocaleDateString()}</p>
                                        <p className="text-sm">
                                            {data.isForecast ? 'Forecast: ' : 'Actual: '} 
                                            <span className="font-mono font-bold">{Math.round(data.cases)}</span> cases
                                        </p>
                                        {data.isForecast && (
                                            <p className="text-xs text-slate-500 mt-1">
                                                95% CI: [{Math.floor(data.ci_lower || 0)} - {Math.ceil(data.ci_upper || 0)}]
                                            </p>
                                        )}
                                    </div>
                                );
                            }
                            return null;
                        }}
                    />
                    
                    {/* Confidence Interval Area */}
                    <Area 
                        type="monotone" 
                        dataKey="ci_upper" 
                        stroke="none" 
                        fill="#bfdbfe" 
                        fillOpacity={0.4} 
                        connectNulls 
                    />
                    <Area 
                        type="monotone" 
                        dataKey="ci_lower" 
                        stroke="none" 
                        fill="#ffffff" 
                        fillOpacity={1} 
                        connectNulls 
                    />

                    {/* Main Lines */}
                    <Line 
                        type="monotone" 
                        dataKey="cases" 
                        stroke={COLORS.neutral} 
                        strokeWidth={2} 
                        dot={{r: 3}} 
                        activeDot={{r: 5}}
                        // Only render line for historical part (hacky way: forecast data uses different stroke via separate line or segment)
                        hide={false}
                    />
                     {/* Overlay Predicted Line in Blue */}
                     <Line 
                        type="monotone" 
                        dataKey={(d) => d.isForecast ? d.cases : null} 
                        stroke={COLORS.primary} 
                        strokeWidth={3}
                        strokeDasharray="5 5"
                        dot={{r: 4, stroke: COLORS.primary, strokeWidth: 2, fill: 'white'}} 
                        name="Forecast"
                        connectNulls
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
};

interface ModelComparisonChartProps {
    data: { name: string; auc: number; rmse: number }[];
}

export const ModelComparisonChart: React.FC<ModelComparisonChartProps> = ({ data }) => {
    return (
        <div className="h-[300px] w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Model Performance (Testing Set)</h3>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                    <XAxis type="number" domain={[0, 1]} tickCount={5} />
                    <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                    <Tooltip cursor={{fill: 'transparent'}} />
                    <Legend />
                    <Bar dataKey="auc" fill={COLORS.success} name="AUC Score (Higher is better)" radius={[0, 4, 4, 0]} barSize={20} />
                    <Bar dataKey="rmse" fill={COLORS.neutral} name="RMSE (Normalized)" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

// Simple sparkline for the Geospatial panel sidebars
export const SimpleSparkline: React.FC<{ data: number[], color: string }> = ({ data, color }) => {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    // SVG points
    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = 100 - ((val - min) / range) * 100;
        return `${x},${y}`;
    }).join(' ');

    return (
        <div className="h-12 w-full">
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    points={points}
                />
            </svg>
        </div>
    );
};
