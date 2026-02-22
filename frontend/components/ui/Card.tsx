import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  topBorderColor?: string;
}

export default function Card({ children, className = "", topBorderColor }: CardProps) {
  return (
    <div
      className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}
      style={topBorderColor ? { borderTopWidth: 3, borderTopColor: topBorderColor } : undefined}
    >
      {children}
    </div>
  );
}
