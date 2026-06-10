import { useState } from 'react'
import { useGameStore } from '@/store/useGameStore'
import { getMedicine, medicines } from '@/data/gameData'
import type { MedicineStock } from '@/data/gameData'
import { X, Package, ShoppingCart, Plus, Minus, AlertTriangle, Shield, CheckCircle2 } from 'lucide-react'

export default function InventoryPanel() {
  const showInventory = useGameStore(s => s.showInventory)
  const closeInventory = useGameStore(s => s.closeInventory)
  const stocks = useGameStore(s => s.stocks)
  const player = useGameStore(s => s.player)
  const buyRegularMedicine = useGameStore(s => s.buyRegularMedicine)
  const playerStats = useGameStore(s => s.playerStats)

  const [buyingMedId, setBuyingMedId] = useState<string | null>(null)
  const [buyQty, setBuyQty] = useState(1)

  if (!showInventory) return null

  const grouped: Record<string, MedicineStock[]> = {}
  for (const stock of stocks) {
    if (!grouped[stock.medicineId]) grouped[stock.medicineId] = []
    grouped[stock.medicineId].push(stock)
  }

  const totalRegular = stocks
    .filter(s => s.batchType === '正规')
    .reduce((sum, s) => sum + s.quantity, 0)
  const totalBlack = stocks
    .filter(s => s.batchType === '黑市')
    .reduce((sum, s) => sum + s.quantity, 0)
  const totalInvestment = stocks
    .reduce((sum, s) => sum + s.purchasePrice * s.quantity, 0)

  function startBuy(medId: string) {
    setBuyingMedId(medId)
    setBuyQty(1)
  }

  function cancelBuy() {
    setBuyingMedId(null)
    setBuyQty(1)
  }

  function confirmBuy() {
    if (!buyingMedId) return
    const ok = buyRegularMedicine(buyingMedId, buyQty)
    if (ok) {
      cancelBuy()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeInventory} />
      <div className="relative z-10 bg-gradient-to-b from-gray-900 to-gray-950 border border-cyan-900/30 rounded-2xl p-5 max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl shadow-cyan-950/20">
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display text-lg tracking-wider text-cyan-300">
              药品库存
            </h2>
          </div>
          <button
            onClick={closeInventory}
            className="p-1.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 hover:text-gray-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4 flex-shrink-0">
          <StatCard label="正规总数" value={`${totalRegular}`} color="cyan" icon={<Shield className="w-3 h-3" />} />
          <StatCard label="黑市总数" value={`${totalBlack}`} color="red" icon={<AlertTriangle className="w-3 h-3" />} />
          <StatCard label="库存投入" value={`${totalInvestment}⬡`} color="yellow" icon={<ShoppingCart className="w-3 h-3" />} />
          <StatCard label="黑市累计节省" value={`${playerStats.blackMarketSavings}⬡`} color="green" icon={<CheckCircle2 className="w-3 h-3" />} />
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {medicines.map(med => (
            <div key={med.id} className="bg-gray-800/40 rounded-xl border border-gray-700/30 overflow-hidden">
              <div className="flex items-center gap-3 p-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${med.color}15`, border: `1px solid ${med.color}30` }}
                >
                  <span className="text-xl" style={{ filter: `drop-shadow(0 0 6px ${med.color}50)` }}>💊</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-200 font-medium">{med.name}</div>
                  <div className="text-[10px] text-gray-500">{med.effect}</div>
                  <div className="text-[10px] text-cyan-600 mt-0.5">正规采购价：{med.cost} ⬡/份</div>
                </div>
                {buyingMedId === med.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setBuyQty(Math.max(1, buyQty - 1))}
                      className="w-7 h-7 rounded bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-sm text-cyan-300 font-display">×{buyQty}</span>
                    <button
                      onClick={() => setBuyQty(buyQty + 1)}
                      className="w-7 h-7 rounded bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : null}
                {buyingMedId === med.id ? (
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={confirmBuy}
                      disabled={player.coins < med.cost * buyQty}
                      className="px-2.5 py-1.5 rounded-lg bg-gradient-to-b from-cyan-800/60 to-cyan-900/60 border border-cyan-600/40 text-cyan-300 text-[10px] font-medium hover:from-cyan-700/70 hover:to-cyan-800/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      买 {med.cost * buyQty}⬡
                    </button>
                    <button
                      onClick={cancelBuy}
                      className="px-2.5 py-1 rounded bg-gray-700/40 border border-gray-600/30 text-gray-400 text-[9px] hover:bg-gray-700/60 transition-colors"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => startBuy(med.id)}
                    className="p-1.5 rounded-lg bg-gray-700/40 border border-gray-600/40 text-gray-400 hover:text-cyan-400 hover:border-cyan-700/40 transition-colors"
                    title="正规渠道采购"
                  >
                    <ShoppingCart className="w-4 h-4" />
                  </button>
                )}
              </div>

              {(grouped[med.id] || []).length === 0 ? (
                <div className="px-3 pb-3">
                  <div className="text-[10px] text-gray-600 text-center py-2 bg-gray-900/40 rounded-lg border border-gray-800/30">
                    暂无库存
                  </div>
                </div>
              ) : (
                <div className="border-t border-gray-700/30">
                  <div className="grid grid-cols-2 gap-1.5 p-2.5">
                    {(grouped[med.id] || []).map(stock => (
                      <StockChip key={stock.id} stock={stock} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 bg-cyan-950/20 rounded-lg border border-cyan-900/20 flex-shrink-0">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-cyan-500 mt-0.5 flex-shrink-0" />
            <div className="text-[11px] text-cyan-400/80 leading-relaxed">
              <div className="font-medium mb-0.5">💡 库存管理提示</div>
              <ul className="space-y-0.5 text-cyan-500/70">
                <li>• <span className="text-cyan-400">正规批次</span>：零污染，品质保证</li>
                <li>• <span className="text-red-400">黑市批次</span>：存在污染率，用前请三思</li>
                <li>• 库存耗尽后可点 <ShoppingCart className="w-3 h-3 inline" /> 正规渠道采购</li>
                <li>• 黑市仅在「黑市药店」弹窗中出售</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, color, icon }: { label: string; value: string; color: 'cyan' | 'red' | 'yellow' | 'green'; icon: React.ReactNode }) {
  const colors = {
    cyan: { text: 'text-cyan-300', bg: 'bg-cyan-950/30', border: 'border-cyan-900/30', icon: 'text-cyan-400' },
    red: { text: 'text-red-300', bg: 'bg-red-950/30', border: 'border-red-900/30', icon: 'text-red-400' },
    yellow: { text: 'text-yellow-300', bg: 'bg-yellow-950/30', border: 'border-yellow-900/30', icon: 'text-yellow-400' },
    green: { text: 'text-green-300', bg: 'bg-green-950/30', border: 'border-green-900/30', icon: 'text-green-400' },
  }[color]

  return (
    <div className={`p-2 rounded-lg ${colors.bg} border ${colors.border}`}>
      <div className={`flex items-center gap-1 text-[9px] text-gray-500 mb-0.5 ${colors.icon}`}>
        {icon}
        <span>{label}</span>
      </div>
      <div className={`font-display text-sm ${colors.text}`}>{value}</div>
    </div>
  )
}

function StockChip({ stock }: { stock: MedicineStock }) {
  const med = getMedicine(stock.medicineId)
  const isBlack = stock.batchType === '黑市'
  const contaminPercent = Math.round(stock.contaminationRate * 100)

  return (
    <div className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[10px] ${
      isBlack
        ? 'bg-red-950/20 border border-red-900/30'
        : 'bg-cyan-950/20 border border-cyan-900/30'
    }`}>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={`font-medium ${isBlack ? 'text-red-400' : 'text-cyan-400'}`}>
          {stock.batchType}
        </span>
        <span className="text-gray-500 text-[9px] truncate">{med?.name}</span>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isBlack && (
          <span className={`${contaminPercent >= 30 ? 'text-red-400' : 'text-orange-400'} text-[9px]`}>
            污染{contaminPercent}%
          </span>
        )}
        <span className={`font-display text-[11px] ${isBlack ? 'text-red-300' : 'text-cyan-300'}`}>
          ×{stock.quantity}
        </span>
      </div>
    </div>
  )
}
