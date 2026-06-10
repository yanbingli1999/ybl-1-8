import { useState } from 'react'
import { useGameStore } from '@/store/useGameStore'
import { getMedicine } from '@/data/gameData'
import type { BlackMarketOffer } from '@/data/gameData'
import { X, Skull, AlertTriangle, Coins, RefreshCw, Handshake, Minus, Plus, Zap } from 'lucide-react'

interface NegotiatingState {
  offerId: string
  bidPrice: number
  quantity: number
  message: string | null
}

export default function BlackMarketDealer() {
  const showBlackMarket = useGameStore(s => s.showBlackMarket)
  const blackMarketOffers = useGameStore(s => s.blackMarketOffers)
  const closeBlackMarket = useGameStore(s => s.closeBlackMarket)
  const refreshBlackMarketOffers = useGameStore(s => s.refreshBlackMarketOffers)
  const negotiateOffer = useGameStore(s => s.negotiateOffer)
  const buyFromBlackMarket = useGameStore(s => s.buyFromBlackMarket)
  const player = useGameStore(s => s.player)

  const [negotiating, setNegotiating] = useState<NegotiatingState | null>(null)

  if (!showBlackMarket) return null

  function startNegotiate(offer: BlackMarketOffer) {
    setNegotiating({
      offerId: offer.id,
      bidPrice: offer.basePrice,
      quantity: 1,
      message: null,
    })
  }

  function cancelNegotiate() {
    setNegotiating(null)
  }

  function updateBid(delta: number) {
    if (!negotiating) return
    const offer = blackMarketOffers.find(o => o.id === negotiating.offerId)
    if (!offer) return
    const newPrice = Math.max(offer.minPrice, Math.min(offer.basePrice, negotiating.bidPrice + delta))
    setNegotiating({ ...negotiating, bidPrice: newPrice, message: null })
  }

  function updateQuantity(delta: number) {
    if (!negotiating) return
    const offer = blackMarketOffers.find(o => o.id === negotiating.offerId)
    if (!offer) return
    const newQty = Math.max(1, Math.min(offer.quantity, negotiating.quantity + delta))
    setNegotiating({ ...negotiating, quantity: newQty, message: null })
  }

  function tryNegotiate() {
    if (!negotiating) return
    const result = negotiateOffer(negotiating.offerId, negotiating.bidPrice, negotiating.quantity)
    setNegotiating({ ...negotiating, message: result.message })
  }

  function confirmBuy() {
    if (!negotiating) return
    const success = buyFromBlackMarket(negotiating.offerId, negotiating.bidPrice, negotiating.quantity)
    if (success) {
      setNegotiating(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={closeBlackMarket} />
      <div className="relative z-10 bg-gradient-to-b from-gray-900 to-gray-950 border border-red-900/40 rounded-2xl p-5 max-w-lg w-full shadow-2xl shadow-red-950/30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Skull className="w-5 h-5 text-red-500" />
            <h2 className="font-display text-lg tracking-wider text-red-400">
              黑市药店
            </h2>
            <span className="text-[10px] text-red-700 bg-red-950/40 px-2 py-0.5 rounded-full border border-red-900/30">
              地下交易
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={refreshBlackMarketOffers}
              className="p-1.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 hover:text-yellow-400 hover:border-yellow-700/40 transition-colors"
              title="刷新货源"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={closeBlackMarket}
              className="p-1.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 hover:text-gray-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4 p-2.5 bg-gray-800/40 rounded-lg border border-gray-700/30">
          <div className="text-xs text-gray-500">你的星币</div>
          <div className="flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-yellow-500" />
            <span className="font-display text-base text-cyan-300">{player.coins} ⬡</span>
          </div>
        </div>

        {negotiating ? (
          <NegotiatePanel
            offer={blackMarketOffers.find(o => o.id === negotiating.offerId)!}
            negotiating={negotiating}
            updateBid={updateBid}
            updateQuantity={updateQuantity}
            tryNegotiate={tryNegotiate}
            confirmBuy={confirmBuy}
            cancelNegotiate={cancelNegotiate}
          />
        ) : (
          <div className="space-y-2.5">
            {blackMarketOffers.length === 0 ? (
              <div className="text-center py-10 text-gray-600 text-sm">
                暂无货源，刷新试试
              </div>
            ) : (
              blackMarketOffers.map(offer => (
                <OfferCard key={offer.id} offer={offer} onSelect={() => startNegotiate(offer)} />
              ))
            )}
          </div>
        )}

        <div className="mt-4 p-3 bg-red-950/20 rounded-lg border border-red-900/20">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="text-[11px] text-red-400/80 leading-relaxed">
              <div className="font-medium mb-0.5">⚠ 风险提示</div>
              <ul className="space-y-0.5 text-red-500/70">
                <li>• 黑市药品有 <span className="text-red-400">污染率</span>，使用可能失效或导致事故</li>
                <li>• 频繁使用黑市药品会增加 <span className="text-red-400">审查概率</span></li>
                <li>• 严重审查会 <span className="text-red-400">没收全部黑市库存</span> 并罚款</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function OfferCard({ offer, onSelect }: { offer: BlackMarketOffer; onSelect: () => void }) {
  const med = getMedicine(offer.medicineId)
  if (!med) return null

  const savingsPercent = Math.round((1 - offer.basePrice / med.cost) * 100)
  const contaminPercent = Math.round(offer.contaminationRate * 100)

  return (
    <div className="bg-gray-800/50 border border-gray-700/40 rounded-xl p-3 hover:border-red-700/40 hover:bg-gray-800/70 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${med.color}20`, border: `1px solid ${med.color}40` }}
          >
            <span className="text-xl" style={{ filter: `drop-shadow(0 0 6px ${med.color}60)` }}>💊</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-200 font-medium">{med.name}</span>
              <span className="text-[9px] text-red-500 bg-red-950/40 px-1.5 py-0.5 rounded border border-red-900/30">
                黑市
              </span>
            </div>
            <div className="text-[10px] text-gray-500 mt-0.5 truncate">{med.effect}</div>
            <div className="text-[10px] text-gray-600 mt-0.5">
              卖家：<span className="text-gray-500 italic">"{offer.sellerQuote}"</span>
            </div>
          </div>
        </div>
        <button
          onClick={onSelect}
          className="flex-shrink-0 px-3 py-2 rounded-lg bg-gradient-to-b from-red-900/50 to-red-950/50 border border-red-700/30 text-red-400 text-xs font-medium hover:from-red-800/60 hover:to-red-900/60 transition-colors"
        >
          <Handshake className="w-3.5 h-3.5 inline mr-1" />
          议价
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-gray-700/30">
        <div className="text-center">
          <div className="text-[9px] text-gray-500 mb-0.5">正规价</div>
          <div className="text-xs text-gray-500 line-through">{med.cost} ⬡</div>
        </div>
        <div className="text-center">
          <div className="text-[9px] text-gray-500 mb-0.5">黑市价</div>
          <div className="text-xs text-yellow-400 font-medium">{offer.basePrice} ⬡</div>
        </div>
        <div className="text-center">
          <div className="text-[9px] text-gray-500 mb-0.5">
            <span className="text-green-500">省</span>
          </div>
          <div className="text-xs text-green-400">-{savingsPercent}%</div>
        </div>
        <div className="text-center">
          <div className="text-[9px] text-gray-500 mb-0.5">
            <span className="text-red-500">污染</span>
          </div>
          <div className="text-xs text-red-400">{contaminPercent}%</div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-2 text-[10px] text-gray-500">
        <span className="flex items-center gap-1">
          <Zap className="w-3 h-3 text-yellow-600" />
          库存 {offer.quantity} 份
        </span>
        <span>最低可砍到 {offer.minPrice} ⬡</span>
      </div>
    </div>
  )
}

function NegotiatePanel({
  offer,
  negotiating,
  updateBid,
  updateQuantity,
  tryNegotiate,
  confirmBuy,
  cancelNegotiate,
}: {
  offer: BlackMarketOffer
  negotiating: NegotiatingState
  updateBid: (delta: number) => void
  updateQuantity: (delta: number) => void
  tryNegotiate: () => void
  confirmBuy: () => void
  cancelNegotiate: () => void
}) {
  const med = getMedicine(offer.medicineId)
  if (!med) return null

  const total = negotiating.bidPrice * negotiating.quantity
  const savingsTotal = (med.cost - negotiating.bidPrice) * negotiating.quantity
  const savingsPercent = Math.round((1 - negotiating.bidPrice / med.cost) * 100)
  const negotiateSuccess = negotiating.message?.includes('达成协议')

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 p-3 bg-gray-800/40 rounded-xl border border-gray-700/30">
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${med.color}20`, border: `1px solid ${med.color}40` }}
        >
          <span className="text-2xl" style={{ filter: `drop-shadow(0 0 8px ${med.color}60)` }}>💊</span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-200 font-medium">{med.name}</span>
            <span className="text-[9px] text-red-500 bg-red-950/40 px-1.5 py-0.5 rounded border border-red-900/30">
              黑市
            </span>
          </div>
          <div className="text-[10px] text-gray-500 mt-0.5">{med.effect}</div>
          <div className="text-[10px] text-red-400/70 mt-0.5">
            污染率：{Math.round(offer.contaminationRate * 100)}%
          </div>
        </div>
      </div>

      <div className="bg-gray-800/30 rounded-xl p-3 border border-gray-700/30 space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-gray-400">单价（砍价）</span>
            <span className="text-[10px] text-gray-600">
              范围 {offer.minPrice} ~ {offer.basePrice} ⬡
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateBid(-1)}
              className="w-8 h-8 rounded-lg bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 text-center">
              <div className="font-display text-xl text-yellow-400">{negotiating.bidPrice} ⬡</div>
              <div className="text-[9px] text-green-400">比正规省 {savingsPercent}%</div>
            </div>
            <button
              onClick={() => updateBid(1)}
              className="w-8 h-8 rounded-lg bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="border-t border-gray-700/30 pt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-gray-400">数量</span>
            <span className="text-[10px] text-gray-600">最多 {offer.quantity} 份</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateQuantity(-1)}
              className="w-8 h-8 rounded-lg bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 text-center">
              <span className="font-display text-xl text-cyan-300">×{negotiating.quantity}</span>
            </div>
            <button
              onClick={() => updateQuantity(1)}
              className="w-8 h-8 rounded-lg bg-gray-700/60 border border-gray-600/40 text-gray-300 hover:bg-gray-700 flex items-center justify-center transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-3 bg-yellow-950/20 rounded-xl border border-yellow-900/30">
        <div className="flex items-center justify-between">
          <span className="text-xs text-yellow-400/80">总价</span>
          <div className="text-right">
            <div className="font-display text-lg text-yellow-400">{total} ⬡</div>
            <div className="text-[10px] text-green-400">预计节省 {savingsTotal} ⬡</div>
          </div>
        </div>
      </div>

      {negotiating.message && (
        <div className={`text-center text-xs py-2 px-3 rounded-lg ${
          negotiateSuccess
            ? 'bg-green-950/30 border border-green-800/30 text-green-400'
            : 'bg-red-950/30 border border-red-800/30 text-red-400'
        }`}>
          {negotiating.message}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={cancelNegotiate}
          className="flex-1 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700/40 text-gray-400 text-sm hover:bg-gray-800 transition-colors"
        >
          取消
        </button>
        {!negotiateSuccess ? (
          <button
            onClick={tryNegotiate}
            className="flex-1 py-2.5 rounded-lg bg-gradient-to-b from-yellow-900/50 to-yellow-950/50 border border-yellow-700/40 text-yellow-400 text-sm font-medium hover:from-yellow-800/60 hover:to-yellow-900/60 transition-colors"
          >
            <Handshake className="w-3.5 h-3.5 inline mr-1" />
            尝试砍价
          </button>
        ) : (
          <button
            onClick={confirmBuy}
            className="flex-1 py-2.5 rounded-lg bg-gradient-to-b from-green-800/60 to-green-900/60 border border-green-600/40 text-green-300 text-sm font-medium hover:from-green-700/70 hover:to-green-800/70 transition-colors"
          >
            确认交易
          </button>
        )}
      </div>
    </div>
  )
}
