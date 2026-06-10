import { useGameStore } from '@/store/useGameStore'
import { getBreed, getMedicine, getActionForMedicine } from '@/data/gameData'
import type { ActionType, MedicineStock } from '@/data/gameData'
import {
  Search, Pill, Syringe, UtensilsCrossed, ShieldAlert, X, Package, AlertTriangle, Shield
} from 'lucide-react'

const actions: { type: ActionType; label: string; icon: typeof Search; color: string; bgColor: string }[] = [
  { type: 'examine', label: '检查', icon: Search, color: 'text-cyan-400', bgColor: 'from-cyan-900/40 to-cyan-800/20' },
  { type: 'medicate', label: '用药', icon: Pill, color: 'text-purple-400', bgColor: 'from-purple-900/40 to-purple-800/20' },
  { type: 'inject', label: '打针', icon: Syringe, color: 'text-green-400', bgColor: 'from-green-900/40 to-green-800/20' },
  { type: 'feed', label: '喂食', icon: UtensilsCrossed, color: 'text-orange-400', bgColor: 'from-orange-900/40 to-orange-800/20' },
  { type: 'isolate', label: '隔离', icon: ShieldAlert, color: 'text-red-400', bgColor: 'from-red-900/40 to-red-800/20' },
]

export default function TreatmentPanel() {
  const activeCaseId = useGameStore(s => s.activeCaseId)
  const cases = useGameStore(s => s.cases)
  const equipment = useGameStore(s => s.equipment)
  const gamePhase = useGameStore(s => s.gamePhase)
  const showMedicineSelector = useGameStore(s => s.showMedicineSelector)
  const pendingAction = useGameStore(s => s.pendingAction)
  const stocks = useGameStore(s => s.stocks)
  const player = useGameStore(s => s.player)
  const loadTestCases = useGameStore(s => s.loadTestCases)
  const examine = useGameStore(s => s.examine)
  const medicate = useGameStore(s => s.medicate)
  const inject = useGameStore(s => s.inject)
  const feed = useGameStore(s => s.feed)
  const isolate = useGameStore(s => s.isolate)
  const selectStock = useGameStore(s => s.selectStock)
  const cancelMedicineSelect = useGameStore(s => s.cancelMedicineSelect)
  const openBlackMarket = useGameStore(s => s.openBlackMarket)
  const toggleInventory = useGameStore(s => s.toggleInventory)
  const buyRegularMedicine = useGameStore(s => s.buyRegularMedicine)

  const selectorTitle = pendingAction === 'feed' ? '选择食物' : pendingAction === 'inject' ? '选择注射剂' : '选择药品'

  const activeCase = cases.find(c => c.id === activeCaseId)
  const breed = activeCase ? getBreed(activeCase.breedId) : null

  if (!activeCase || !breed) return null

  const isDisabled = gamePhase === 'accident' || gamePhase === 'result'

  function isActionAvailable(type: ActionType): boolean {
    if (isDisabled) return false
    const equip = equipment.find(e => e.requiredAction === type)
    return equip?.status === 'normal'
  }

  function handleAction(type: ActionType) {
    switch (type) {
      case 'examine': examine(); break
      case 'medicate': medicate(); break
      case 'inject': inject(); break
      case 'feed': feed(); break
      case 'isolate': isolate(); break
    }
  }

  const availableStocks: (MedicineStock & { medName: string; medColor: string; medEffect: string; regularCost: number })[] = []
  for (const stock of stocks) {
    const med = getMedicine(stock.medicineId)
    if (!med) continue
    if (pendingAction) {
      const stockAction = getActionForMedicine(stock.medicineId)
      if (stockAction !== pendingAction) continue
    }
    availableStocks.push({
      ...stock,
      medName: med.name,
      medColor: med.color,
      medEffect: med.effect,
      regularCost: med.cost,
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xs tracking-widest text-gray-400 uppercase">
          诊疗操作
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleInventory}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-900/20 border border-cyan-800/30 text-cyan-500 text-[10px] hover:bg-cyan-900/40 transition-colors"
            title="查看库存"
          >
            <Package className="w-3 h-3" />
            库存
          </button>
          <button
            onClick={openBlackMarket}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-900/20 border border-red-800/30 text-red-500 text-[10px] hover:bg-red-900/40 transition-colors"
            title="黑市药店"
          >
            <AlertTriangle className="w-3 h-3" />
            黑市
          </button>
          {activeCase.examined && (
            <span className="text-[10px] text-cyan-500 bg-cyan-900/30 px-2 py-0.5 rounded-full">
              ✓ 已检查
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {actions.map(({ type, label, icon: Icon, color, bgColor }) => {
          const available = isActionAvailable(type)
          const equip = equipment.find(e => e.requiredAction === type)

          return (
            <button
              key={type}
              onClick={() => handleAction(type)}
              disabled={!available}
              className={`
                relative flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all duration-200
                bg-gradient-to-b ${bgColor}
                border ${available ? 'border-gray-700/50 hover:border-gray-600' : 'border-gray-800/30'}
                ${available ? 'hover:scale-105 hover:shadow-lg cursor-pointer' : 'opacity-40 cursor-not-allowed'}
                ${type === 'examine' && activeCase.examined ? 'ring-1 ring-cyan-700/30' : ''}
              `}
            >
              <Icon className={`w-5 h-5 ${available ? color : 'text-gray-600'}`} />
              <span className={`text-[11px] font-medium ${available ? 'text-gray-300' : 'text-gray-600'}`}>
                {label}
              </span>
              {equip?.status === 'damaged' && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              )}
            </button>
          )
        })}
      </div>

      {showMedicineSelector && (
        <div className="relative bg-gray-900/80 border border-purple-700/30 rounded-xl p-3 backdrop-blur-sm">
          <button
            onClick={cancelMedicineSelect}
            className="absolute top-2 right-2 text-gray-500 hover:text-gray-300"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center justify-between mb-2 pr-6">
            <h4 className="text-xs text-purple-400 font-display tracking-wide">{selectorTitle}</h4>
            <span className="text-[10px] text-cyan-500">余额 {player.coins} ⬡</span>
          </div>

          {availableStocks.length === 0 ? (
            <div className="space-y-2 py-4">
              <div className="text-center text-xs text-gray-500 py-3">
                {pendingAction === 'feed' ? '食物库存为空，请先采购' : pendingAction === 'inject' ? '注射剂库存为空，请先采购' : '药品库存为空，请先采购'}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={toggleInventory}
                  className="flex-1 py-2 rounded-lg bg-cyan-900/30 border border-cyan-700/30 text-cyan-400 text-[11px] hover:bg-cyan-900/50 transition-colors"
                >
                  <Package className="w-3 h-3 inline mr-1" />
                  正规采购
                </button>
                <button
                  onClick={openBlackMarket}
                  className="flex-1 py-2 rounded-lg bg-red-900/30 border border-red-700/30 text-red-400 text-[11px] hover:bg-red-900/50 transition-colors"
                >
                  <AlertTriangle className="w-3 h-3 inline mr-1" />
                  黑市砍价
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
              {availableStocks.map(stock => (
                <StockButton key={stock.id} stock={stock} onSelect={() => selectStock(stock.id)} />
              ))}
              <div className="pt-1 border-t border-gray-700/30 mt-1">
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={toggleInventory}
                    className="flex-1 py-1.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 text-[10px] hover:bg-gray-800 hover:text-cyan-400 transition-colors"
                  >
                    <Package className="w-3 h-3 inline mr-1" />
                    采购正规
                  </button>
                  <button
                    onClick={openBlackMarket}
                    className="flex-1 py-1.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 text-[10px] hover:bg-gray-800 hover:text-red-400 transition-colors"
                  >
                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                    去黑市
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-center py-2">
        <div className="pet-display">
          <div className={`pet-${breed.shape}`} style={{ color: breed.color }}>
            <span className="text-5xl block animate-pet-idle">{breed.emoji}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function StockButton({ stock, onSelect }: { stock: MedicineStock & { medName: string; medColor: string; medEffect: string; regularCost: number }; onSelect: () => void }) {
  const isBlack = stock.batchType === '黑市'
  const contaminPercent = Math.round(stock.contaminationRate * 100)
  const savedPer = stock.regularCost - stock.purchasePrice
  const savedPercent = stock.regularCost > 0 ? Math.round((savedPer / stock.regularCost) * 100) : 0

  return (
    <button
      onClick={onSelect}
      className={`relative flex items-center gap-3 p-2 rounded-lg border transition-all text-left ${
        isBlack
          ? 'bg-gray-800/60 border-red-800/30 hover:border-red-600/50 hover:bg-red-950/20'
          : 'bg-gray-800/60 border-gray-700/40 hover:border-cyan-600/40 hover:bg-cyan-950/20'
      }`}
    >
      <div className="relative">
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: stock.medColor, boxShadow: `0 0 8px ${stock.medColor}40` }}
        />
        {isBlack && (
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-600 flex items-center justify-center" title="黑市批次">
            <AlertTriangle className="w-2 h-2 text-white" />
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-200">{stock.medName}</span>
          <span className={`text-[9px] px-1 py-0.5 rounded ${
            isBlack
              ? 'bg-red-950/40 border border-red-900/30 text-red-400'
              : 'bg-cyan-950/40 border border-cyan-900/30 text-cyan-400'
          }`}>
            {isBlack ? <><AlertTriangle className="w-2 h-2 inline mr-0.5" />黑市</> : <><Shield className="w-2 h-2 inline mr-0.5" />正规</>}
          </span>
        </div>
        <div className="text-[10px] text-gray-500 truncate">{stock.medEffect}</div>
        <div className="flex items-center gap-2 mt-0.5">
          {isBlack ? (
            <span className={`text-[9px] ${contaminPercent >= 30 ? 'text-red-400' : 'text-orange-400'}`}>
              污染率 {contaminPercent}%
            </span>
          ) : (
            <span className="text-[9px] text-cyan-500">零污染 ✓</span>
          )}
          {isBlack && savedPer > 0 && (
            <span className="text-[9px] text-green-400">比正规省 {savedPercent}%</span>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
        <span className={`font-display text-sm ${isBlack ? 'text-red-300' : 'text-cyan-300'}`}>×{stock.quantity}</span>
        <div className="flex items-center gap-0.5">
          <span className="text-[10px] text-gray-500">{stock.purchasePrice}⬡/份</span>
        </div>
      </div>
    </button>
  )
}
