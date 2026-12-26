import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const colorThemes = {
  blue: 'bg-blue-500/10 text-blue-600 border-blue-100',
  emerald: 'bg-emerald-500/10 text-emerald-600 border-emerald-100',
  purple: 'bg-purple-500/10 text-purple-600 border-purple-100',
  amber: 'bg-amber-500/10 text-amber-600 border-amber-100',
  rose: 'bg-rose-500/10 text-rose-600 border-rose-100',
  indigo: 'bg-indigo-500/10 text-indigo-600 border-indigo-100',
};

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue', trend, trendText }) => {
  const theme = colorThemes[color] || colorThemes.blue;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{title}</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl border ${theme} group-hover:scale-110 transition-transform`}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        )}
      </div>

      {trend !== undefined && (
        <div className="mt-3 pt-3 border-t border-slate-50 flex items-center gap-1.5 text-xs">
          {trend >= 0 ? (
            <span className="inline-flex items-center text-emerald-600 font-semibold">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              +{trend}%
            </span>
          ) : (
            <span className="inline-flex items-center text-rose-600 font-semibold">
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
              {trend}%
            </span>
          )}
          <span className="text-slate-400">{trendText || 'from last period'}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
