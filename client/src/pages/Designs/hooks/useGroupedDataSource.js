import { useMemo } from 'react';

export default function useGroupedDataSource({
  quoteItems,
  fees,
  hardwareSubtotal,
  roomFilter,
  categoryFilter,
  roomSortOrder,
  installFeeMode,
  groupBy = 'room',
}) {
  return useMemo(() => {
    const result = [];
    const roomKey = (r) => r || '未分配';

    if (groupBy === 'category') {
      // --- 按产品类别分组，合并同 id 产品 ---
      const filtered = categoryFilter != null
        ? quoteItems.filter(i => (i.category_name || '未分类') === categoryFilter)
        : quoteItems;

      // 按类别分组，同一 id 合并数量
      const catMap = new Map(); // category -> { items: [], mergedProducts: Map<id, merged> }
      filtered.forEach(item => {
        const cat = item.category_name || '未分类';
        if (!catMap.has(cat)) catMap.set(cat, []);
        catMap.get(cat).push(item);
      });

      // 类别按名称排序
      const sortedCats = [...catMap.keys()].sort((a, b) => a.localeCompare(b));

      sortedCats.forEach((cat, catIdx) => {
        const catItems = catMap.get(cat);
        // 合并同类产品：相同 id 的产品数量叠加
        const mergedMap = new Map(); // id -> merged item
        catItems.forEach(item => {
          const id = item.id;
          if (mergedMap.has(id)) {
            const existing = mergedMap.get(id);
            existing.quantity += item.quantity || 0;
          } else {
            mergedMap.set(id, { ...item, quantity: item.quantity || 0 });
          }
        });
        const merged = [...mergedMap.values()];

        const catTotal = merged.filter(i => !i.is_gift)
          .reduce((s, i) => s + ((i.unit_price || 0) + (installFeeMode === 'embedded' ? (i.install_price || 0) : 0)) * (i.quantity || 0), 0);
        const catQuantity = merged.reduce((s, i) => s + (i.quantity || 0), 0);

        result.push({
          key: `group_hdr_${cat}_${catIdx}`,
          _rowType: 'group-header',
          _groupLabel: cat,
          _groupCount: merged.length,
          _groupQuantity: catQuantity,
          _groupTotal: catTotal,
        });

        merged.forEach((item, idx) => {
          const isLast = idx === merged.length - 1;
          result.push({
            ...item,
            _rowType: 'product',
            _catRowSpan: 0,
            _catName: null,
            _isLastInGroup: isLast,
          });
        });
      });
    } else {
      // --- 按房间分组（现有逻辑） ---
      const filtered = roomFilter != null
        ? quoteItems.filter(i => roomKey(i.room) === roomFilter)
        : quoteItems;
      const roomOrder = (roomSortOrder && roomSortOrder.length > 0)
        ? [...roomSortOrder]
        : [...new Set(filtered.map(i => roomKey(i.room)))];
      const sorted = [...filtered].sort((a, b) => {
        const ra = roomOrder.indexOf(roomKey(a.room));
        const rb = roomOrder.indexOf(roomKey(b.room));
        if (ra !== rb) return (ra === -1 ? 999 : ra) - (rb === -1 ? 999 : rb);
        return (a.category_name || '').localeCompare(b.category_name || '');
      });

      let lastRoom = undefined;

      sorted.forEach((item) => {
        const room = roomKey(item.room);
        const cat = item.category_name || '';

        if (room !== lastRoom) {
          lastRoom = room;
          const roomName = room;
          const roomItems = sorted.filter(i => roomKey(i.room) === room);
          const roomTotal = roomItems.filter(i => !i.is_gift)
            .reduce((s, i) => s + ((i.unit_price || 0) + (installFeeMode === 'embedded' ? (i.install_price || 0) : 0)) * (i.quantity || 0), 0);
          const roomQuantity = roomItems.reduce((s, i) => s + (i.quantity || 0), 0);
          result.push({
            key: `room_hdr_${roomName}`,
            _rowType: 'room-header',
            roomName,
            roomCount: roomItems.length,
            roomQuantity,
            roomTotal,
          });
        }

        const sameCat = sorted.filter(i => roomKey(i.room) === room && (i.category_name || '') === cat);
        const firstOfCat = sameCat[0] === item;

        result.push({
          ...item,
          _rowType: 'product',
          _catRowSpan: firstOfCat ? sameCat.length : 0,
          _catName: firstOfCat ? (cat || '未分类') : null,
        });
      });

      // Mark last product in each room for bottom border
      const seenRooms = new Set();
      for (let i = result.length - 1; i >= 0; i--) {
        const row = result[i];
        if (row._rowType === 'product') {
          const r = roomKey(row.room);
          if (!seenRooms.has(r)) {
            seenRooms.add(r);
            row._isLastInRoom = true;
          }
        }
      }

      // Propagate room boundary to category rowSpan source rows
      for (let i = 0; i < result.length; i++) {
        const row = result[i];
        if (row._rowType === 'product' && row._catRowSpan > 0) {
          const spanEnd = i + row._catRowSpan - 1;
          if (spanEnd < result.length && result[spanEnd]._isLastInRoom) {
            row._catEndsRoom = true;
          }
        }
      }
    }

    if (fees.length > 0) {
      result.push({ key: 'fee_label', _rowType: 'fee-label', _catRowSpan: 1, _groupLabel: '其他费用' });
      fees.forEach(f => {
        result.push({
          key: `fee_${f.key}`,
          _rowType: 'fee',
          feeName: f.fee_name,
          feeType: f.fee_type,
          feeValue: f.fee_value,
          feeAmount: f.fee_type === 'percent'
            ? hardwareSubtotal * f.fee_value / 100
            : (f.fee_value || 0),
          _catRowSpan: 1,
        });
      });
    }

    return result;
  }, [quoteItems, fees, hardwareSubtotal, roomFilter, categoryFilter, roomSortOrder, installFeeMode, groupBy]);
}
