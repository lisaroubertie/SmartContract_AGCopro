
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'text-blue-600',
  background = 'bg-blue-50',
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">

      <div className="flex justify-between items-start">

        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <h3 className="text-3xl font-bold text-primary mt-3">
            {value}
          </h3>
        </div>

        <div className={`p-3 rounded-xl ${background}`}>
          <Icon size={24} className={color} />
        </div>

      </div>

      <p className="text-xs text-slate-400 mt-4">
        {subtitle}
      </p>

    </div>
  )
}
