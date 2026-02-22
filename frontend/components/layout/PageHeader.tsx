interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-heading font-bold text-navy">{title}</h1>
      <div className="w-12 h-1 bg-teal rounded mt-2" />
      {subtitle && <p className="text-grayDark mt-3 text-sm">{subtitle}</p>}
    </div>
  );
}
