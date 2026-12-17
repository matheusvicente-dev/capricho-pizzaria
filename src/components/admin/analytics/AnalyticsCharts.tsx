import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCurrencyBRL,
  type CategoryChartPoint,
  type DailyChartPoint,
} from "@/components/admin/analytics/metrics";

interface AnalyticsChartsProps {
  chartDailyData: DailyChartPoint[];
  chartCategoryData: CategoryChartPoint[];
  isSingleDay: boolean;
}

/** Renders the sales trend area chart and category distribution pie chart via Recharts. */
export function AnalyticsCharts({
  chartDailyData,
  chartCategoryData,
  isSingleDay,
}: AnalyticsChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* GRÁFICO DE VENDAS DIÁRIAS / HORÁRIO */}
      <div className="lg:col-span-2 bg-gray-950 rounded-xl border border-gray-800 p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white">
              {isSingleDay ? "Vendas por Horário" : "Evolução de Vendas"}
            </h3>
            <p className="text-xs text-gray-400">
              {isSingleDay
                ? "Faturamento e volume distribuídos por hora do dia"
                : "Faturamento e volume de pedidos no período selecionado"}
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          {chartDailyData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Nenhuma venda registrada no período selecionado.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDailyData}>
                <defs>
                  <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="displayDate" stroke="#6b7280" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#6b7280"
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={(val) => `R$${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    borderColor: "#374151",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                  formatter={(val) => [`R$ ${formatCurrencyBRL(Number(val ?? 0))}`, "Vendas"]}
                  labelFormatter={(label) => (isSingleDay ? `Horário: ${label}` : `Data: ${label}`)}
                />
                <Area
                  type="monotone"
                  dataKey="vendas"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorVendas)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* GRÁFICO DE DISTRIBUIÇÃO POR CATEGORIA */}
      <div className="bg-gray-950 rounded-xl border border-gray-800 p-5 shadow-lg flex flex-col">
        <h3 className="text-base font-bold text-white mb-1">Vendas por Categoria</h3>
        <p className="text-xs text-gray-400 mb-3">Participação de cada tipo de produto</p>

        <div className="h-52 w-full flex-1 relative">
          {chartCategoryData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Sem dados para o gráfico.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartCategoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                >
                  {chartCategoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111827",
                    borderColor: "#374151",
                    borderRadius: "8px",
                    color: "#fff",
                  }}
                  formatter={(val, name) => [
                    `R$ ${formatCurrencyBRL(Number(val ?? 0))}`,
                    String(name ?? ""),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* LEGENDA CUSTOMIZADA */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-800/80 text-xs">
          {chartCategoryData.map((c) => (
            <div key={c.name} className="flex items-center gap-1.5 text-gray-300">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: c.color }}
              />
              <span className="truncate">{c.name}:</span>
              <span className="font-semibold text-white ml-auto">{c.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
