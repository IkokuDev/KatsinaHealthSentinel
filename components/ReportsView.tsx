import React, { useState, useMemo } from 'react';
import { LGAData } from '../types';
import { 
    FileText, 
    Download, 
    Calendar, 
    CheckCircle, 
    AlertTriangle, 
    Printer, 
    Share2, 
    Bot, 
    RefreshCw,
    TrendingUp,
    MapPin
} from 'lucide-react';

interface ReportsViewProps {
    dataset: LGAData[];
}

interface Report {
    id: string;
    title: string;
    date: string;
    week: number;
    status: 'Ready' | 'Draft' | 'Archived';
    summary: string;
    isCurrent?: boolean;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ dataset }) => {
    const [selectedReportId, setSelectedReportId] = useState<string>('curr-48');
    const [isGenerating, setIsGenerating] = useState(false);

    // Mock Archive of previous reports
    const archives: Report[] = [
        { id: 'curr-48', title: 'Weekly Surveillance Report (Week 48)', date: 'Nov 25, 2024', week: 48, status: 'Draft', summary: 'Pending generation...', isCurrent: true },
        { id: 'arch-47', title: 'Weekly Surveillance Report (Week 47)', date: 'Nov 18, 2024', week: 47, status: 'Ready', summary: 'Cholera cases stabilized in Funtua. New measles cluster in Daura.' },
        { id: 'arch-46', title: 'Weekly Surveillance Report (Week 46)', date: 'Nov 11, 2024', week: 46, status: 'Ready', summary: 'Seasonal malaria peak observed in southern LGAs.' },
        { id: 'arch-45', title: 'Weekly Surveillance Report (Week 45)', date: 'Nov 04, 2024', week: 45, status: 'Archived', summary: 'Routine surveillance data. No major alerts.' },
    ];

    // Dynamic Statistics for the Current Report
    const reportStats = useMemo(() => {
        // Top 3 Risk LGAs
        const topRisk = [...dataset].sort((a, b) => b.risk_score - a.risk_score).slice(0, 3);
        
        // Total Cases (Mock for "This Week")
        const totalCasesCurrent = dataset.reduce((acc, lga) => acc + (lga.data[lga.data.length - 1]?.cases || 0), 0);
        const totalCasesPrev = dataset.reduce((acc, lga) => acc + (lga.data[lga.data.length - 2]?.cases || 0), 0);
        const trend = ((totalCasesCurrent - totalCasesPrev) / (totalCasesPrev || 1)) * 100;

        return {
            topRisk,
            totalCasesCurrent,
            trend,
            outbreakCount: dataset.filter(d => d.risk_score > 70).length
        };
    }, [dataset]);

    const handleGenerate = () => {
        setIsGenerating(true);
        setTimeout(() => {
            setIsGenerating(false);
        }, 1500);
    };

    const currentReport = archives.find(r => r.id === selectedReportId) || archives[0];

    return (
        <div className="flex h-[calc(100vh-140px)] gap-6">
            {/* Left Sidebar: Report Archive */}
            <div className="w-80 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h3 className="font-semibold text-slate-700">Report Archive</h3>
                    <p className="text-xs text-slate-500 mt-1">Official Ministry Documents</p>
                </div>
                <div className="overflow-y-auto flex-1 p-3 space-y-2 custom-scrollbar">
                    {archives.map(report => (
                        <div 
                            key={report.id}
                            onClick={() => setSelectedReportId(report.id)}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${
                                selectedReportId === report.id 
                                ? 'bg-blue-50 border-blue-200 shadow-sm' 
                                : 'bg-white border-slate-100 hover:border-slate-300'
                            }`}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-medium text-slate-800 text-sm">{report.title}</span>
                                {report.isCurrent && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">NEW</span>}
                            </div>
                            <div className="flex justify-between items-center text-xs text-slate-500">
                                <span className="flex items-center gap-1"><Calendar size={10} /> {report.date}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                                    report.status === 'Ready' ? 'bg-green-100 text-green-700' :
                                    report.status === 'Draft' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'
                                }`}>
                                    {report.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50">
                    <button className="w-full py-2 bg-white border border-slate-300 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors flex items-center justify-center gap-2">
                        <Download size={16} /> Download All Archives
                    </button>
                </div>
            </div>

            {/* Right: Document Viewer */}
            <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="bg-red-100 p-2 rounded-lg text-red-600">
                            <FileText size={20} />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-800 text-lg">{currentReport.title}</h2>
                            <p className="text-xs text-slate-500">Document ID: KH-SURV-{currentReport.week}-2024</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        {currentReport.isCurrent && (
                             <button 
                                onClick={handleGenerate}
                                disabled={isGenerating}
                                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 shadow-sm"
                            >
                                <RefreshCw size={16} className={isGenerating ? "animate-spin" : ""} />
                                {isGenerating ? 'Generating...' : 'Refresh Data'}
                             </button>
                        )}
                        <button className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
                            <Printer size={18} />
                        </button>
                        <button className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200">
                            <Share2 size={18} />
                        </button>
                        <button className="px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-900 transition-colors flex items-center gap-2">
                            <Download size={16} /> PDF
                        </button>
                    </div>
                </div>

                {/* Document Body (A4 Simulation) */}
                <div className="flex-1 overflow-y-auto bg-slate-100 p-8 custom-scrollbar flex justify-center">
                    <div className="bg-white w-full max-w-3xl min-h-[800px] shadow-lg p-12 text-slate-800 relative animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* Letterhead */}
                        <div className="border-b-2 border-slate-800 pb-6 mb-8 flex justify-between items-end">
                            <div>
                                <h1 className="text-3xl font-bold text-slate-900">KATSINA STATE</h1>
                                <p className="text-sm font-medium text-slate-500 uppercase tracking-widest mt-1">Ministry of Health</p>
                                <p className="text-xs text-slate-400 mt-1">Epidemiology Unit • Disease Surveillance & Notification</p>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-xl">WEEK {currentReport.week}</p>
                                <p className="text-sm text-slate-500">{currentReport.date}</p>
                            </div>
                        </div>

                        {/* Executive Summary */}
                        <div className="mb-8">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2 mb-3 flex items-center gap-2">
                                <Bot size={16} className="text-blue-500" /> Executive Summary
                            </h3>
                            <div className="text-sm leading-relaxed text-slate-700 text-justify">
                                <p className="mb-3">
                                    <span className="font-bold">Situation Update:</span> In Week {currentReport.week}, a total of <span className="font-bold">{reportStats.totalCasesCurrent} confirmed cases</span> were reported across the state, representing a <span className={`font-bold ${reportStats.trend > 0 ? 'text-red-600' : 'text-green-600'}`}>{Math.abs(reportStats.trend).toFixed(1)}% {reportStats.trend > 0 ? 'increase' : 'decrease'}</span> compared to the previous week.
                                </p>
                                <p className="mb-3">
                                    <span className="font-bold">Key Alerts:</span> {reportStats.outbreakCount} LGAs have triggered the high-risk threshold. Immediate attention is required in <span className="font-bold text-red-600">{reportStats.topRisk[0]?.name}, {reportStats.topRisk[1]?.name}, and {reportStats.topRisk[2]?.name}</span> where transmission rates are accelerating.
                                </p>
                                <p>
                                    <span className="font-bold">Forecast:</span> Predictive modeling (XGBoost) indicates a potential 20% rise in Cholera cases in the northern border regions over the next 14 days due to forecasted heavy rainfall (see Rainfall Index).
                                </p>
                            </div>
                        </div>

                        {/* Priority Areas Table */}
                        <div className="mb-8">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2 mb-3 flex items-center gap-2">
                                <AlertTriangle size={16} className="text-orange-500" /> Priority Action Areas
                            </h3>
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                        <th className="text-left py-2 px-3">LGA</th>
                                        <th className="text-left py-2 px-3">Risk Score</th>
                                        <th className="text-left py-2 px-3">Primary Driver</th>
                                        <th className="text-left py-2 px-3">Recommended Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reportStats.topRisk.map((lga, idx) => (
                                        <tr key={lga.id} className="border-b border-slate-100">
                                            <td className="py-3 px-3 font-semibold">{lga.name}</td>
                                            <td className="py-3 px-3">
                                                <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">{lga.risk_score.toFixed(0)}</span>
                                            </td>
                                            <td className="py-3 px-3 text-slate-600">
                                                {idx === 0 ? 'Water Contamination' : idx === 1 ? 'Market Mobility' : 'Low Immunization'}
                                            </td>
                                            <td className="py-3 px-3 text-slate-600 italic">
                                                {idx === 0 ? 'Chlorine Distribution' : idx === 1 ? 'Sentinel Screening' : 'Catch-up Campaign'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-6 mb-8">
                             <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                                <h4 className="text-xs font-bold text-slate-500 mb-2">EPIDEMIC CURVE STATUS</h4>
                                <div className="flex items-center gap-2 text-green-700">
                                    <TrendingUp size={20} />
                                    <span className="font-bold text-lg">Plateauing</span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">Growth rate slowing in 60% of LGAs.</p>
                             </div>
                             <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                                <h4 className="text-xs font-bold text-slate-500 mb-2">SURVEILLANCE COMPLETENESS</h4>
                                <div className="flex items-center gap-2 text-blue-700">
                                    <CheckCircle size={20} />
                                    <span className="font-bold text-lg">94.2%</span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">32/34 LGAs reported on time.</p>
                             </div>
                        </div>

                        {/* Footer */}
                        <div className="mt-12 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-400">
                            <p>Generated by Katsina Health Sentinel System v1.0</p>
                            <p>Authorized Signature: _______________________</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};