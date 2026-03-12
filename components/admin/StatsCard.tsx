import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: number;
  icon: ReactNode;
  color: 'blue' | 'green' | 'red';
}

const colorMap = {
  blue: 'bg-blue-600',
  green: 'bg-green-600',
  red: 'bg-red-500',
};

export default function StatsCard({ title, value, icon, color }: StatsCardProps) {
  return (
    <div className={`${colorMap[color]} rounded-lg p-4 text-white flex flex-col gap-2`}>
      <div className="flex items-center gap-2 text-sm">
        {icon}
        <span>{title}</span>
      </div>
      <div className="text-2xl font-bold text-center">{value.toLocaleString()}</div>
    </div>
  );
}
