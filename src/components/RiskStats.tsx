import { useGameStore } from '@/store/useGameStore'
import { TrendingDown, TrendingUp, AlertTriangle, ShieldCheck, Skull, Ban, PiggyBank } from 'lucide-react'

export default function RiskStats() {
  const playerStats = useGameStore(s => s.playerStats)
  const stocks = useGameStore(s => s.stocks)
  const blackMarketUsageCount = useGameStore(s => s.blackMarketUsageCount)

  const blackStockQty = stocks
    .filter(s => s.batchType === '黑市')
    .reduce((sum, s) => sum + s.quantity, 0)
  const regularStockQty = stocks
    .filter(s => s.batchType === '正规')
    .reduce((sum, s) => sum + s.quantity, 0)

  const totalTreatments = playerStats.legitimateUses + blackMarketUsageCount
  const netProfit = playerStats.blackMarketSavings - playerStats.totalFines
  const riskLevel = blackMarketUsageCount >= 10 ? '高危' : blackMarketUsageCount >= 5 ? '中风险' : blackMarketUsageCount > 0 ? '低风险' : '安全'
  const riskColor = blackMarketUsageCount >= 10 ? 'text-red-400' : blackMarketUsageCount >= 5 ? 'text-orange-400' : blackMarketUsageCount > 0 ? 'text-yellow-400' : 'text-green-400'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xs tracking-widest text-gray-400 uppercase">
          风险收益分析
        </h3>
        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${riskColor} ${
          blackMarketUsageCount >= 10 ? 'bg-red-950/40 border-red-900/30'
          : blackMarketUsageCount >= 5 ? 'bg-orange-950/40 border-orange-900/30'
          : blackMarketUsageCount > 0 ? 'bg-yellow-950/40 border-yellow-900/30'
          : 'bg-green-950/40 border-green-900/30'
        }`}>
          {riskLevel}
        </span>
      </div>

      <div className="bg-gray-800/30 rounded-lg border border-gray-700/30 overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-gray-700/20">
          <div className="p-2.5 bg-gray-800/30">
            <div className="flex items-center gap-1 text-[9px] text-gray-500 mb-1">
              <PiggyBank className="w-3 h-3 text-green-500" />
              <span>黑市节省</span>
            </div>
            <div className="font-display text-sm text-green-400">
              {playerStats.blackMarketSavings >= 0 ? '+' : ''}{playerStats.blackMarketSavings} ⬡
            </div>
          </div>
          <div className="p-2.5 bg-gray-800/30">
            <div className="flex items-center gap-1 text-[9px] text-gray-500 mb-1">
              <Ban className="w-3 h-3 text-red-500" />
              <span>审查罚款</span>
            </div>
            <div className="font-display text-sm text-red-400">
              -{playerStats.totalFines} ⬡
            </div>
          </div>
        </div>

        <div className="p-2.5 border-t border-gray-700/30 bg-gray-900/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-gray-500">净利润（节省-罚款）</span>
            <div className="flex items-center gap-1">
              {netProfit >= 0 ? (
                <TrendingUp className="w-3 h-3 text-green-400" />
              ) : (
                <TrendingDown className="w-3 h-3 text-red-400" />
              )}
              <span className={`font-display text-sm ${netProfit >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                {netProfit >= 0 ? '+' : ''}{netProfit} ⬡
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <StatMini
          icon={<ShieldCheck className="w-3 h-3 text-cyan-400" />}
          label="正规使用"
          value={`${playerStats.legitimateUses}`}
          color="cyan"
        />
        <StatMini
          icon={<Skull className="w-3 h-3 text-red-400" />}
          label="黑市使用"
          value={`${blackMarketUsageCount}`}
          color="red"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <StatMini
          icon={<AlertTriangle className="w-3 h-3 text-orange-400" />}
          label="污染事故"
          value={`${playerStats.contaminationIncidents}`}
          color="orange"
        />
        <StatMini
          icon={<Ban className="w-3 h-3 text-purple-400" />}
          label="审查次数"
          value={`${playerStats.auditCount}`}
          color="purple"
        />
      </div>

      <div className="p-2.5 bg-gray-800/30 rounded-lg border border-gray-700/30">
        <div className="text-[10px] text-gray-500 mb-2">当前库存构成</div>
        <div className="flex gap-2 h-2 rounded-full overflow-hidden bg-gray-700/50">
          {regularStockQty > 0 && (
            <div
              className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all"
              style={{ width: `${(regularStockQty / (regularStockQty + blackStockQty || 1)) * 100}%` }}
            />
          )}
          {blackStockQty > 0 && (
            <div
              className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all"
              style={{ width: `${(blackStockQty / (regularStockQty + blackStockQty || 1)) * 100}%` }}
            />
          )}
        </div>
        <div className="flex justify-between mt-2 text-[9px]">
          <span className="text-cyan-500">正规 ×{regularStockQty}</span>
          <span className="text-red-500">黑市 ×{blackStockQty}</span>
        </div>
      </div>

      {totalTreatments > 0 && (
        <div className="p-2.5 bg-gray-900/40 rounded-lg border border-gray-800/30">
          <div className="text-[10px] text-gray-500 mb-1">黑市使用率</div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full transition-all"
                style={{ width: `${(blackMarketUsageCount / totalTreatments) * 100}%` }}
              />
            </div>
            <span className="text-[10px] text-orange-400 w-10 text-right">
              {Math.round((blackMarketUsageCount / totalTreatments) * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function StatMini({ icon, label, value, color }: {
  icon: React.ReactNode; label: string; value: string;
  color: 'cyan' | 'red' | 'orange' | 'purple'
}) {
  const styles = {
    cyan: 'bg-cyan-950/20 border-cyan-900/30',
    red: 'bg-red-950/20 border-red-900/30',
    orange: 'bg-orange-950/20 border-orange-900/30',
    purple: 'bg-purple-950/20 border-purple-900/30',
  }
  const textColors = {
    cyan: 'text-cyan-300',
    red: 'text-red-300',
    orange: 'text-orange-300',
    purple: 'text-purple-300',
  }

  return (
    <div className={`p-2 rounded-lg border ${styles[color]}`}>
      <div className="flex items-center gap-1 text-[9px] text-gray-500 mb-0.5">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`font-display text-sm ${textColors[color]}`}>{value}</div>
    </div>
  )
}
