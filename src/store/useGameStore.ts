import { create } from 'zustand'
import {
  type PetCase,
  type Player,
  type Equipment,
  type GamePhase,
  type DiagnosisResult,
  type ActionType,
  type AccidentType,
  type MedicineStock,
  type BlackMarketOffer,
  type AuditEvent,
  type PlayerStats,
  initialEquipment,
  generatePetCase,
  generateInitialCases,
  generateTestCases,
  getDisease,
  getMedicine,
  generateAllBlackMarketOffers,
  createStockFromOffer,
  createRegularStock,
  shouldTriggerAudit,
  generateAuditEvent,
} from '@/data/gameData'

interface GameState {
  cases: PetCase[]
  activeCaseId: string | null
  player: Player
  equipment: Equipment[]
  gamePhase: GamePhase
  accidentType: AccidentType | null
  diagnosisResult: DiagnosisResult | null
  actionCooldowns: Record<ActionType, number>
  selectedMedicineId: string | null
  showMedicineSelector: boolean
  pendingAction: 'medicate' | 'inject' | 'feed' | null

  stocks: MedicineStock[]
  showBlackMarket: boolean
  blackMarketOffers: BlackMarketOffer[]
  selectedStockId: string | null
  showInventory: boolean

  auditEvent: AuditEvent | null
  showAudit: boolean
  playerStats: PlayerStats
  blackMarketUsageCount: number

  selectCase: (id: string) => void
  examine: () => void
  medicate: () => void
  inject: () => void
  feed: () => void
  isolate: () => void
  selectMedicine: (id: string) => void
  cancelMedicineSelect: () => void
  performTreatment: (action: ActionType, stockId?: string | null) => void
  selectStock: (stockId: string) => void
  repairEquipment: (id: string) => void
  dismissResult: () => void
  dismissAccident: () => void
  generateNewCase: () => void
  loadTestCases: () => void
  resetGame: () => void

  openBlackMarket: () => void
  closeBlackMarket: () => void
  refreshBlackMarketOffers: () => void
  negotiateOffer: (offerId: string, bidPrice: number, quantity: number) => { success: boolean; message: string }
  buyFromBlackMarket: (offerId: string, agreedPrice: number, quantity: number) => boolean
  buyRegularMedicine: (medicineId: string, quantity: number) => boolean
  toggleInventory: () => void
  closeInventory: () => void
  dismissAudit: () => void
}

const initialPlayer: Player = {
  coins: 200,
  level: 1,
  exp: 0,
  cured: 0,
  misdiagnosed: 0,
  totalIncome: 0,
}

const initialPlayerStats: PlayerStats = {
  blackMarketPurchases: 0,
  blackMarketSavings: 0,
  contaminationIncidents: 0,
  auditCount: 0,
  totalFines: 0,
  legitimateUses: 0,
}

const initialStocks: MedicineStock[] = [
  createRegularStock('stabilizer', 3),
  createRegularStock('gravity_pill', 3),
  createRegularStock('cosmic_kibble', 5),
  createRegularStock('soft_syrup', 2),
  createRegularStock('shine_serum', 2),
]

const expPerLevel = 100

function getCoinsForUrgency(urgency: PetCase['urgency']): number {
  switch (urgency) {
    case 'low': return 30
    case 'medium': return 50
    case 'high': return 80
  }
}

function getPenaltyForAccident(urgency: PetCase['urgency']): number {
  switch (urgency) {
    case 'low': return 20
    case 'medium': return 35
    case 'high': return 60
  }
}

function getActionLabel(action: ActionType): string {
  switch (action) {
    case 'examine': return '检查'
    case 'medicate': return '用药'
    case 'inject': return '打针'
    case 'feed': return '喂食'
    case 'isolate': return '隔离'
  }
}

export const useGameStore = create<GameState>((set, get) => ({
  cases: generateInitialCases(5),
  activeCaseId: null,
  player: { ...initialPlayer },
  equipment: initialEquipment.map(e => ({ ...e })),
  gamePhase: 'idle',
  accidentType: null,
  diagnosisResult: null,
  actionCooldowns: {
    examine: 0,
    medicate: 0,
    inject: 0,
    feed: 0,
    isolate: 0,
  },
  selectedMedicineId: null,
  showMedicineSelector: false,
  pendingAction: null,

  stocks: initialStocks.map(s => ({ ...s })),
  showBlackMarket: false,
  blackMarketOffers: [],
  selectedStockId: null,
  showInventory: false,

  auditEvent: null,
  showAudit: false,
  playerStats: { ...initialPlayerStats },
  blackMarketUsageCount: 0,

  selectCase: (id: string) => {
    const state = get()
    if (state.gamePhase === 'accident' || state.gamePhase === 'result') return
    set({
      activeCaseId: id,
      gamePhase: 'diagnosing',
      showMedicineSelector: false,
      selectedMedicineId: null,
      selectedStockId: null,
      pendingAction: null,
    })
  },

  examine: () => {
    const state = get()
    const activeCase = state.cases.find(c => c.id === state.activeCaseId)
    if (!activeCase) return

    const scanner = state.equipment.find(e => e.requiredAction === 'examine')
    if (scanner?.status !== 'normal') return
    if (state.actionCooldowns.examine > Date.now()) return

    const updatedCases = state.cases.map(c =>
      c.id === activeCase.id ? { ...c, examined: true } : c
    )

    set({
      cases: updatedCases,
      actionCooldowns: { ...state.actionCooldowns, examine: Date.now() + 3000 },
    })
  },

  medicate: () => {
    set({ showMedicineSelector: true, pendingAction: 'medicate' })
  },

  inject: () => {
    set({ showMedicineSelector: true, pendingAction: 'inject' })
  },

  feed: () => {
    set({ showMedicineSelector: true, pendingAction: 'feed' })
  },

  isolate: () => {
    get().performTreatment('isolate')
  },

  selectMedicine: (id: string) => {
  },

  cancelMedicineSelect: () => {
    set({ showMedicineSelector: false, selectedMedicineId: null, selectedStockId: null, pendingAction: null })
  },

  selectStock: (stockId: string) => {
    const state = get()
    const action = state.pendingAction
    if (!action) return

    const stock = state.stocks.find(s => s.id === stockId)
    if (!stock || stock.quantity <= 0) return

    state.performTreatment(action, stockId)
  },

  performTreatment: (action: ActionType, stockId?: string | null) => {
    const state = get()
    const activeCase = state.cases.find(c => c.id === state.activeCaseId)
    if (!activeCase) return

    const disease = getDisease(activeCase.diseaseId)
    if (!disease) return

    const requiredEquip = state.equipment.find(e => e.requiredAction === action)
    if (requiredEquip?.status !== 'normal' && action !== 'examine') return

    let usedStock: MedicineStock | undefined = undefined
    let medicineCost = 0
    let medicineId: string | null = null

    if (stockId) {
      usedStock = state.stocks.find(s => s.id === stockId)
      if (!usedStock || usedStock.quantity <= 0) return
      medicineCost = usedStock.purchasePrice
      medicineId = usedStock.medicineId
    }

    const actionCorrect = action === disease.correctAction
    const needsMedicine = disease.medicineId !== null
    const medicineCorrect = !needsMedicine || (medicineId !== null && medicineId === disease.medicineId)

    let errorType: 'action' | 'medicine' | 'funds' | null = null
    if (!actionCorrect) errorType = 'action'
    else if (actionCorrect && !medicineCorrect) errorType = 'medicine'

    let isCorrect = actionCorrect && medicineCorrect

    let contaminationTriggered = false
    let contaminationMessage = ''
    let auditTriggered = false

    if (isCorrect && usedStock?.batchType === '黑市') {
      if (Math.random() < usedStock.contaminationRate) {
        isCorrect = false
        contaminationTriggered = true
        contaminationMessage = `黑市「${getMedicine(usedStock.medicineId)?.name || '药品'}」遭到污染！`
        errorType = 'medicine'
      }
    }

    if (usedStock?.batchType === '黑市' && !auditTriggered) {
      const nextUsageCount = state.blackMarketUsageCount + 1
      if (shouldTriggerAudit(nextUsageCount)) {
        auditTriggered = true
      }
    }

    if (isCorrect) {
      const coinsEarned = getCoinsForUrgency(activeCase.urgency)
      const expGain = activeCase.urgency === 'high' ? 30 : activeCase.urgency === 'medium' ? 20 : 10
      const netCoins = coinsEarned
      const newExp = state.player.exp + expGain
      const levelUp = newExp >= expPerLevel
      const newLevel = levelUp ? state.player.level + 1 : state.player.level
      const newExpAfterLevel = levelUp ? newExp - expPerLevel : newExp

      const updatedCases = state.cases.map(c =>
        c.id === activeCase.id ? { ...c, status: 'cured' as const } : c
      )

      const updatedStocks = usedStock
        ? state.stocks.map(s =>
            s.id === usedStock.id ? { ...s, quantity: s.quantity - 1 } : s
          ).filter(s => s.quantity > 0)
        : state.stocks

      const itemType = action === 'feed' ? '食物' : action === 'inject' ? '注射剂' : '药品'
      let message = `诊断正确！${activeCase.petName} 的「${disease.name}」已治愈！`
      if (usedStock) {
        message += `（使用${usedStock.batchType}${itemType}）`
      }

      const batchBonus = usedStock?.batchType === '黑市'
        ? ` [黑市${itemType}，节省 ${(getMedicine(usedStock.medicineId)?.cost || 0) - usedStock.purchasePrice} ⬡]`
        : ''

      const result: DiagnosisResult = {
        success: true,
        diseaseName: disease.name,
        actionTaken: action,
        correctAction: disease.correctAction,
        medicineUsed: medicineId,
        correctMedicine: disease.medicineId,
        coinsEarned: netCoins,
        medicineCost,
        accidentType: null,
        damagedEquipment: null,
        message: message + batchBonus,
        errorType: null,
      }

      const newStats = { ...state.playerStats }
      if (usedStock?.batchType === '黑市') {
        const origMed = getMedicine(usedStock.medicineId)
        newStats.blackMarketSavings += (origMed?.cost || 0) - usedStock.purchasePrice
      } else if (usedStock) {
        newStats.legitimateUses += 1
      }

      set({
        cases: updatedCases,
        stocks: updatedStocks,
        player: {
          ...state.player,
          coins: state.player.coins + netCoins,
          level: newLevel,
          exp: newExpAfterLevel,
          cured: state.player.cured + 1,
          totalIncome: state.player.totalIncome + coinsEarned,
        },
        gamePhase: 'result',
        diagnosisResult: result,
        showMedicineSelector: false,
        selectedMedicineId: null,
        selectedStockId: null,
        pendingAction: null,
        playerStats: newStats,
        blackMarketUsageCount: usedStock?.batchType === '黑市' ? state.blackMarketUsageCount + 1 : state.blackMarketUsageCount,
      })

      if (auditTriggered) {
        setTimeout(() => {
          const audit = generateAuditEvent(updatedStocks.filter(s => s.batchType === '黑市').length)
          let finalStocks = [...updatedStocks]
          if (audit.stocksConfiscated.length > 0) {
            finalStocks = finalStocks.filter(s => s.batchType !== '黑市')
          }
          const auditStats = { ...get().playerStats }
          auditStats.auditCount += 1
          auditStats.totalFines += audit.coinsLost
          set({
            auditEvent: audit,
            showAudit: true,
            stocks: finalStocks,
            player: {
              ...get().player,
              coins: Math.max(0, get().player.coins - audit.coinsLost),
            },
            playerStats: auditStats,
          })
        }, 800)
      }
    } else {
      const penalty = getPenaltyForAccident(activeCase.urgency)
      const totalDeduction = penalty
      const damagedEquipId = disease.accidentType === 'bite'
        ? requiredEquip?.id || null
        : null

      const updatedCases = state.cases.map(c =>
        c.id === activeCase.id ? { ...c, status: 'accident' as const } : c
      )

      const updatedEquipment = damagedEquipId
        ? state.equipment.map(e =>
            e.id === damagedEquipId ? { ...e, status: 'damaged' as const } : e
          )
        : state.equipment

      const updatedStocks = usedStock
        ? state.stocks.map(s =>
            s.id === usedStock.id ? { ...s, quantity: s.quantity - 1 } : s
          ).filter(s => s.quantity > 0)
        : state.stocks

      let message = ''
      const itemType = action === 'feed' ? '食物' : action === 'inject' ? '注射剂' : '药品'
      if (contaminationTriggered) {
        message = contaminationMessage
      } else if (errorType === 'action') {
        message = `误诊！${activeCase.petName} 患的是「${disease.name}」，应该${getActionLabel(disease.correctAction)}而不是${getActionLabel(action)}！`
      } else if (errorType === 'medicine') {
        const correctMed = disease.medicineId ? getMedicine(disease.medicineId) : null
        const usedMed = medicineId ? getMedicine(medicineId) : null
        message = `用错${itemType}了！${activeCase.petName} 患的是「${disease.name}」，应该用「${correctMed?.name || '正确物品'}」而不是「${usedMed?.name || '未知物品'}」！`
      }
      if (usedStock) {
        message += `（使用${usedStock.batchType}${itemType}已消耗）`
      }

      const result: DiagnosisResult = {
        success: false,
        diseaseName: disease.name,
        actionTaken: action,
        correctAction: disease.correctAction,
        medicineUsed: medicineId,
        correctMedicine: disease.medicineId,
        coinsEarned: -totalDeduction,
        medicineCost,
        accidentType: disease.accidentType,
        damagedEquipment: damagedEquipId,
        message,
        errorType,
      }

      const newStats = { ...state.playerStats }
      if (contaminationTriggered) newStats.contaminationIncidents += 1
      if (usedStock?.batchType === '黑市') {
        newStats.blackMarketSavings += 0
      }

      set({
        cases: updatedCases,
        equipment: updatedEquipment,
        stocks: updatedStocks,
        player: {
          ...state.player,
          coins: Math.max(0, state.player.coins - totalDeduction),
          misdiagnosed: state.player.misdiagnosed + 1,
        },
        gamePhase: 'accident',
        accidentType: disease.accidentType,
        diagnosisResult: result,
        showMedicineSelector: false,
        selectedMedicineId: null,
        selectedStockId: null,
        pendingAction: null,
        playerStats: newStats,
        blackMarketUsageCount: usedStock?.batchType === '黑市' ? state.blackMarketUsageCount + 1 : state.blackMarketUsageCount,
      })

      if (auditTriggered) {
        setTimeout(() => {
          const audit = generateAuditEvent(updatedStocks.filter(s => s.batchType === '黑市').length)
          let finalStocks = [...updatedStocks]
          if (audit.stocksConfiscated.length > 0) {
            finalStocks = finalStocks.filter(s => s.batchType !== '黑市')
          }
          const auditStats = { ...get().playerStats }
          auditStats.auditCount += 1
          auditStats.totalFines += audit.coinsLost
          set({
            auditEvent: audit,
            showAudit: true,
            stocks: finalStocks,
            player: {
              ...get().player,
              coins: Math.max(0, get().player.coins - audit.coinsLost),
            },
            playerStats: auditStats,
          })
        }, 800)
      }
    }
  },

  repairEquipment: (id: string) => {
    const state = get()
    const equip = state.equipment.find(e => e.id === id)
    if (!equip || equip.status === 'normal') return
    if (state.player.coins < equip.repairCost) return

    set({
      equipment: state.equipment.map(e =>
        e.id === id ? { ...e, status: 'normal' as const } : e
      ),
      player: {
        ...state.player,
        coins: state.player.coins - equip.repairCost,
      },
    })
  },

  dismissResult: () => {
    const state = get()
    const remainingCases = state.cases.filter(c => c.status !== 'cured' && c.status !== 'accident')
    while (remainingCases.length < 4) {
      remainingCases.push(generatePetCase())
    }

    set({
      activeCaseId: null,
      gamePhase: 'idle',
      diagnosisResult: null,
      cases: remainingCases,
    })
  },

  dismissAccident: () => {
    const state = get()
    const remainingCases = state.cases.filter(c => c.status !== 'cured' && c.status !== 'accident')
    while (remainingCases.length < 4) {
      remainingCases.push(generatePetCase())
    }

    set({
      activeCaseId: null,
      gamePhase: 'idle',
      accidentType: null,
      diagnosisResult: null,
      cases: remainingCases,
    })
  },

  generateNewCase: () => {
    const state = get()
    const newCase = generatePetCase()
    set({ cases: [...state.cases, newCase] })
  },

  loadTestCases: () => {
    set({
      cases: generateTestCases(),
      activeCaseId: null,
      gamePhase: 'idle',
      accidentType: null,
      diagnosisResult: null,
      showMedicineSelector: false,
      selectedMedicineId: null,
      selectedStockId: null,
      pendingAction: null,
    })
  },

  resetGame: () => {
    set({
      cases: generateInitialCases(5),
      activeCaseId: null,
      player: { ...initialPlayer },
      equipment: initialEquipment.map(e => ({ ...e })),
      gamePhase: 'idle',
      accidentType: null,
      diagnosisResult: null,
      actionCooldowns: {
        examine: 0,
        medicate: 0,
        inject: 0,
        feed: 0,
        isolate: 0,
      },
      showMedicineSelector: false,
      selectedMedicineId: null,
      selectedStockId: null,
      pendingAction: null,
      stocks: initialStocks.map(s => ({ ...s })),
      showBlackMarket: false,
      blackMarketOffers: [],
      showInventory: false,
      auditEvent: null,
      showAudit: false,
      playerStats: { ...initialPlayerStats },
      blackMarketUsageCount: 0,
    })
  },

  openBlackMarket: () => {
    const state = get()
    set({
      showBlackMarket: true,
      blackMarketOffers: state.blackMarketOffers.length > 0
        ? state.blackMarketOffers
        : generateAllBlackMarketOffers(3),
    })
  },

  closeBlackMarket: () => {
    set({ showBlackMarket: false })
  },

  refreshBlackMarketOffers: () => {
    set({ blackMarketOffers: generateAllBlackMarketOffers(3)
    })
  },

  negotiateOffer: (offerId: string, bidPrice: number, quantity: number) => {
    const offer = get().blackMarketOffers.find(o => o.id === offerId)
    if (!offer) return { success: false, message: '报价不存在' }

    const totalCost = bidPrice * quantity
    if (bidPrice < offer.minPrice) {
      return {
        success: false,
        message: `出价太低！卖家最低接受 ${offer.minPrice} ⬡ / 个，总价 ${offer.minPrice * quantity} ⬡`,
      }
    }

    const state = get()
    if (state.player.coins < totalCost) {
      return {
        success: false,
        message: `星币不足！需要 ${totalCost} ⬡，你只有 ${state.player.coins} ⬡`,
      }
    }

    return {
      success: true,
      message: `达成协议！${quantity} 个，总价 ${totalCost} ⬡`,
    }
  },

  buyFromBlackMarket: (offerId: string, agreedPrice: number, quantity: number) => {
    const state = get()
    const offer = state.blackMarketOffers.find(o => o.id === offerId)
    if (!offer) return false

    const totalCost = agreedPrice * quantity
    if (state.player.coins < totalCost) return false
    if (agreedPrice < offer.minPrice) return false
    if (quantity <= 0 || quantity > offer.quantity) return false

    const newStock = createStockFromOffer(offer, agreedPrice, quantity)

    const existingSameStock = state.stocks.find(
      s => s.medicineId === newStock.medicineId
        && s.batchType === newStock.batchType
        && s.purchasePrice === newStock.purchasePrice
        && s.contaminationRate === newStock.contaminationRate
    )

    let updatedStocks: MedicineStock[]
    if (existingSameStock) {
      updatedStocks = state.stocks.map(s =>
        s.id === existingSameStock.id
          ? { ...s, quantity: s.quantity + newStock.quantity }
          : s
      )
    } else {
      updatedStocks = [...state.stocks, newStock]
    }

    const updatedOffers = state.blackMarketOffers.map(o =>
      o.id === offerId
        ? { ...o, quantity: o.quantity - quantity }
        : o
    ).filter(o => o.quantity > 0)

    const med = getMedicine(offer.medicineId)
    const savings = ((med?.cost || 0) - agreedPrice) * quantity

    const newStats = { ...state.playerStats }
    newStats.blackMarketPurchases += quantity
    newStats.blackMarketSavings += savings

    set({
      stocks: updatedStocks,
      blackMarketOffers: updatedOffers,
      player: { ...state.player, coins: state.player.coins - totalCost },
      playerStats: newStats,
    })

    return true
  },

  buyRegularMedicine: (medicineId: string, quantity: number) => {
    const state = get()
    const med = getMedicine(medicineId)
    if (!med) return false

    const totalCost = med.cost * quantity
    if (state.player.coins < totalCost) return false

    const existingStock = state.stocks.find(
      s => s.medicineId === medicineId && s.batchType === '正规'
    )

    let updatedStocks: MedicineStock[]
    if (existingStock) {
      updatedStocks = state.stocks.map(s =>
        s.id === existingStock.id
          ? { ...s, quantity: s.quantity + quantity }
          : s
      )
    } else {
      updatedStocks = [...state.stocks, createRegularStock(medicineId, quantity)]
    }

    set({
      stocks: updatedStocks,
      player: { ...state.player, coins: state.player.coins - totalCost },
    })
    return true
  },

  toggleInventory: () => {
    set(s => ({ showInventory: !s.showInventory }))
  },

  closeInventory: () => {
    set({ showInventory: false })
  },

  dismissAudit: () => {
    set({
      auditEvent: null,
      showAudit: false,
    })
  },
}))
