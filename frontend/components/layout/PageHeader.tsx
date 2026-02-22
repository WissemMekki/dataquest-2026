interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-heading font-bold text-navy tracking-tight">{title}</h1>
      <div className="w-10 h-0.5 bg-teal rounded-full mt-2.5" />
      {subtitle && <p className="text-grayMid mt-3 text-sm">{subtitle}</p>}
    </div>
  );
}
