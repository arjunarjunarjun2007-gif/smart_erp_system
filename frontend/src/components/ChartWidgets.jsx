import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Modern chart default styling
ChartJS.defaults.font.family = 'Inter, sans-serif';
ChartJS.defaults.color = '#64748b';

// Attendance Doughnut Chart
export const AttendanceDoughnut = ({ percentage = 85, title = "Today's Attendance" }) => {
  const data = {
    labels: ['Present', 'Absent'],
    datasets: [
      {
        data: [percentage, Math.max(0, 100 - percentage)],
        backgroundColor: ['#0c8fe9', '#e2e8f0'],
        borderColor: ['#ffffff', '#ffffff'],
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, padding: 15 },
      },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.label}: ${context.raw}%`,
        },
      },
    },
  };

  return (
    <div className="relative flex flex-col items-center justify-center h-56 w-full">
      <Doughnut data={data} options={options} />
      <div className="absolute top-[40%] flex flex-col items-center pointer-events-none">
        <span className="text-2xl font-extrabold text-slate-800">{percentage}%</span>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Attendance</span>
      </div>
    </div>
  );
};

// Department Distribution Bar Chart
export const DepartmentBar = ({ departments = [] }) => {
  const labels = departments.map((d) => d.code || d.name);
  const counts = departments.map((d) => d.count || d.studentCount || 0);

  const data = {
    labels: labels.length > 0 ? labels : ['CSE', 'ECE', 'IT', 'MECH', 'CIVIL'],
    datasets: [
      {
        label: 'Enrolled Students',
        data: counts.length > 0 ? counts : [18, 12, 11, 8, 6],
        backgroundColor: '#0c8fe9',
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
      },
      x: {
        grid: { display: false },
      },
    },
  };

  return (
    <div className="h-56 w-full">
      <Bar data={data} options={options} />
    </div>
  );
};

// Attendance Trend Line Chart
export const AttendanceTrendLine = ({ trends = [] }) => {
  const defaultLabels = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
  const defaultValues = [88, 86, 92, 89, 85, 91, 94];

  const labels = trends.length > 0 ? trends.map((t) => t._id || t.date || t.label) : defaultLabels;
  const values = trends.length > 0 ? trends.map((t) => (t.total > 0 ? ((t.present / t.total) * 100).toFixed(1) : 85)) : defaultValues;

  const data = {
    labels,
    datasets: [
      {
        label: 'Attendance Rate (%)',
        data: values,
        borderColor: '#0c8fe9',
        backgroundColor: 'rgba(12, 143, 233, 0.1)',
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#025aa1',
        pointRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        min: 50,
        max: 100,
        grid: { color: '#f1f5f9' },
      },
      x: {
        grid: { display: false },
      },
    },
  };

  return (
    <div className="h-60 w-full">
      <Line data={data} options={options} />
    </div>
  );
};

// Student Performance Breakdown Bar Chart
export const PerformanceDistributionChart = ({ ranges = [] }) => {
  const hasRealData = Array.isArray(ranges) && ranges.length > 0;
  const labels = hasRealData
    ? ranges.map((r) => r.label || r._id)
    : ['< 6.0 CGPA', '6.0 - 7.49 CGPA', '7.5 - 8.99 CGPA', '>= 9.0 CGPA'];
  const values = hasRealData ? ranges.map((r) => r.count || 0) : [0, 0, 0, 0];

  const data = {
    labels,
    datasets: [
      {
        label: 'Number of Students',
        data: values,
        backgroundColor: ['#f43f5e', '#f59e0b', '#10b981', '#6366f1'],
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { precision: 0 },
        grid: { color: '#f1f5f9' },
      },
      x: {
        grid: { display: false },
      },
    },
  };

  return (
    <div className="h-56 w-full">
      <Bar data={data} options={options} />
    </div>
  );
};

// Department-wise Average CGPA Bar Chart
export const CgpaDepartmentBar = ({ departments = [] }) => {
  const labels = departments.map((d) => d.code || d.departmentCode || d.name || 'Dept');
  const values = departments.map((d) => Number(d.avgCgpa || 0));

  const data = {
    labels,
    datasets: [
      {
        label: 'Avg CGPA',
        data: values,
        backgroundColor: ['#4f46e5', '#0c8fe9', '#10b981', '#8b5cf6', '#f59e0b'],
        borderRadius: 8,
        barPercentage: 0.55,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 10, grid: { color: '#f1f5f9' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="h-60 w-full">
      <Bar data={data} options={options} />
    </div>
  );
};

// Semester-wise Academic Performance Trend Line Chart
export const SemesterTrendLine = ({ trends = [] }) => {
  const labels = trends.map((t) => t.label || `Sem ${t.semester}`);
  const values = trends.map((t) => Number(t.avgPercentage || 0));

  const data = {
    labels,
    datasets: [
      {
        label: 'Average Marks (%)',
        data: values,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.12)',
        fill: true,
        tension: 0.35,
        pointBackgroundColor: '#4f46e5',
        pointRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 100, grid: { color: '#f1f5f9' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="h-60 w-full">
      <Line data={data} options={options} />
    </div>
  );
};

// Subject-wise Marks / Attendance Percentage Bar Chart
export const SubjectPerformanceBar = ({ subjects = [], valueKey = 'avgPercentage', datasetLabel = 'Average (%)', color = '#0c8fe9' }) => {
  const labels = subjects.map((s) => s.code || s.subjectCode || s.name || s.subjectName || 'Subj');
  const values = subjects.map((s) => Number(s[valueKey] ?? s.percentage ?? 0));

  const data = {
    labels,
    datasets: [
      {
        label: datasetLabel,
        data: values,
        backgroundColor: values.map((v) => (v < 60 ? '#f43f5e' : v < 75 ? '#f59e0b' : color)),
        borderRadius: 6,
        barPercentage: 0.6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 100, grid: { color: '#f1f5f9' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="h-60 w-full">
      <Bar data={data} options={options} />
    </div>
  );
};

// Generic Comparison Bar Chart (Placements, Company Hires, etc.)
export const PlacementComparisonBar = ({ items = [], labelKey = 'label', valueKey = 'value', datasetLabel = 'Count', color = '#10b981' }) => {
  const labels = items.map((item) => item[labelKey] || 'Item');
  const values = items.map((item) => Number(item[valueKey] || 0));

  const data = {
    labels,
    datasets: [
      {
        label: datasetLabel,
        data: values,
        backgroundColor: color,
        borderRadius: 8,
        barPercentage: 0.55,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
      x: { grid: { display: false } },
    },
  };

  return (
    <div className="h-60 w-full">
      <Bar data={data} options={options} />
    </div>
  );
};
