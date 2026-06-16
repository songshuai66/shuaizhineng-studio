import { useMemo } from 'react';

export function useQuotePricing(quoteItems, fees, discountPercent, discountMode = 'unified', installFeeMode = 'off') {
  const hardwareSubtotal = useMemo(() =>
    quoteItems
      .filter(i => !i.is_gift)
      .reduce((s, i) => s + (i.unit_price || 0) * (i.quantity || 0), 0),
  [quoteItems]);

  const giftItems = useMemo(() =>
    quoteItems.filter(i => i.is_gift),
  [quoteItems]);

  const installTotal = useMemo(() => {
    if (installFeeMode === 'off') return 0;
    return quoteItems
      .filter(i => !i.is_gift)
      .reduce((s, i) => s + (i.install_price || 0) * (i.quantity || 0), 0);
  }, [quoteItems, installFeeMode]);

  const feeTotal = useMemo(() =>
    fees.reduce((s, f) => {
      if (f.fee_type === 'percent') return s + hardwareSubtotal * (f.fee_value || 0) / 100;
      return s + (f.fee_value || 0);
    }, 0),
  [fees, hardwareSubtotal]);

  const discountedHardware = useMemo(() => {
    if (discountMode === 'individual') {
      return quoteItems
        .filter(i => !i.is_gift)
        .reduce((s, i) => {
          const price = i.unit_price || 0;
          const qty = i.quantity || 0;
          const itemDiscount = i.item_discount != null ? i.item_discount : 100;
          return s + price * qty * itemDiscount / 100;
        }, 0);
    }
    // 折扣只应用于产品价，不包含安装费
    return hardwareSubtotal * discountPercent / 100;
  }, [hardwareSubtotal, discountPercent, discountMode, quoteItems]);

  const finalTotal = useMemo(() =>
    discountedHardware + installTotal + feeTotal,
  [discountedHardware, installTotal, feeTotal]);

  return { hardwareSubtotal, giftItems, installTotal, feeTotal, discountedHardware, finalTotal };
}
