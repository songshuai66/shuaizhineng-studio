import { useState, useMemo } from 'react';

export function useRoomManager() {
  const [currentRoom, setCurrentRoom] = useState('客厅');

  const getRoomList = (quoteItems) => {
    const rooms = new Set();
    quoteItems.forEach(item => {
      if (item.room) rooms.add(item.room);
    });
    return [...rooms].sort();
  };

  const assignRoom = (product) => ({
    ...product,
    room: currentRoom || '',
  });

  return { currentRoom, setCurrentRoom, getRoomList, assignRoom };
}
